// The sense → decide → validate → act → check loop. Pure TS: inject an
// LLMBackend, a tool registry, and an environment getter. All state lives in
// the Ledger (persisted every transition), which is what makes kill-and-resume
// and the Live→Gemma handoff work.
import {
  AGENT_MAX_ITERATIONS,
  AGENT_MAX_REPAIRS,
  AGENT_MIN_BATTERY_PCT,
  LEDGER_COMPACT_AFTER,
} from '../config';
import { parseAction, ThoughtStreamer } from './actionParser';
import type { Ledger } from './ledger';
import { buildMessages, buildSystemPrompt, formatEnv } from './promptBuilder';
import type {
  AgentAction,
  AgentPhase,
  EnvironmentSnapshot,
  LLMBackend,
  ToolSpec,
} from './types';

export interface RuntimeDeps {
  backend: LLMBackend;
  tools: ToolSpec[];
  ledger: Ledger;
  getEnv: () => Promise<EnvironmentSnapshot>;
  /** Live-streamed thought fragments for the timeline UI. */
  onThought?: (fragment: string) => void;
}

export interface PendingApproval {
  action: AgentAction;
  tool: ToolSpec;
}

/**
 * Hard-coded red-flag escalation, independent of anything the model says
 * (track bar: deferral boundaries are not model-mediated). Scans observation
 * text; a hit forces a danger note the model must plan around and the UI
 * surfaces as an emergency card.
 */
const RED_FLAGS: Array<{ pattern: RegExp; note: string }> = [
  {
    pattern: /anaphyla|can't breathe|cannot breathe|unconscious|not breathing|severe bleeding|chest pain/i,
    note: 'RED FLAG: possible life-threatening emergency detected. Recommend immediate SOS. Do not rely on first-aid steps alone.',
  },
  {
    pattern: /snake ?bite|venom/i,
    note: 'RED FLAG: envenomation risk. Keep the user still, recommend SOS escalation.',
  },
];

export class AgentRuntime {
  private deps: RuntimeDeps;
  private systemPrompt: string;
  private running = false;
  private aborted = false;
  private approvalResolver: ((approved: boolean) => void) | null = null;
  private userReplyResolver: ((reply: string) => void) | null = null;

  constructor(deps: RuntimeDeps) {
    this.deps = deps;
    this.systemPrompt = buildSystemPrompt(deps.tools);
  }

  get phase(): AgentPhase {
    return this.deps.ledger.snapshot.phase;
  }

  get pendingApproval(): PendingApproval | null {
    const events = this.deps.ledger.snapshot.events;
    for (let i = events.length - 1; i >= 0; i--) {
      const e = events[i];
      if (e.type === 'approval_result') return null;
      if (e.type === 'approval_request') {
        const tool = this.deps.tools.find(t => t.name === e.tool);
        if (!tool) return null;
        return {
          tool,
          action: { thought: e.reason, action: e.tool, args: e.args, confidence: 1 },
        };
      }
    }
    return null;
  }

  get pendingQuestion(): string | null {
    const events = this.deps.ledger.snapshot.events;
    for (let i = events.length - 1; i >= 0; i--) {
      const e = events[i];
      if (e.type === 'user_reply') return null;
      if (e.type === 'ask_user') return e.question;
    }
    return null;
  }

  async startMission(mission: string): Promise<void> {
    if (this.running) throw new Error('Mission already running');
    this.aborted = false;
    this.deps.ledger.startMission(mission);
    await this.senseInitial();
    await this.loop();
  }

  /** Continue a persisted mission after an app kill or brain handoff. */
  async resume(): Promise<void> {
    if (this.running) throw new Error('Mission already running');
    if (!this.deps.ledger.resumable) return;
    this.aborted = false;
    const phase = this.deps.ledger.snapshot.phase;
    // If we died awaiting input, stay awaiting — the UI re-renders the card
    // from pendingApproval/pendingQuestion and resolution re-enters the loop.
    if (phase === 'awaiting_approval' || phase === 'awaiting_user') return;
    await this.loop();
  }

  resolveApproval(approved: boolean): void {
    if (this.approvalResolver) {
      this.approvalResolver(approved);
      return;
    }
    // Post-kill resume: the app died while awaiting approval, so no loop() is
    // suspended on a resolver. Record the decision, run the tool if approved,
    // and re-enter the loop detached.
    if (this.deps.ledger.snapshot.phase === 'awaiting_approval' && !this.running) {
      const pending = this.pendingApproval;
      this.deps.ledger.append({
        type: 'approval_result',
        tool: pending?.tool.name ?? 'unknown',
        approved,
        at: Date.now(),
      });
      void (async () => {
        if (approved && pending) await this.executeTool(pending.tool, pending.action);
        await this.loop();
      })();
    }
  }

  resolveUserReply(reply: string): void {
    if (this.userReplyResolver) {
      this.userReplyResolver(reply);
      return;
    }
    if (this.deps.ledger.snapshot.phase === 'awaiting_user' && !this.running) {
      this.deps.ledger.append({ type: 'user_reply', text: reply, at: Date.now() });
      void this.loop();
    }
  }

  async abort(): Promise<void> {
    this.aborted = true;
    this.approvalResolver?.(false);
    this.userReplyResolver?.('');
    this.deps.ledger.setPhase('aborted');
  }

  // ------------------------------------------------------------------ loop

  private async senseInitial(): Promise<void> {
    this.deps.ledger.setPhase('sensing');
    const env = await this.deps.getEnv();
    this.deps.ledger.append({ type: 'env', text: formatEnv(env), at: Date.now() });
    if (env.batteryPct != null && env.batteryPct < AGENT_MIN_BATTERY_PCT && !env.charging) {
      this.deps.ledger.append({
        type: 'note',
        severity: 'warn',
        text: `Battery critically low (${Math.round(env.batteryPct)}%). Finish the mission in as few steps as possible.`,
        at: Date.now(),
      });
    }
  }

  private async loop(): Promise<void> {
    this.running = true;
    const { ledger } = this.deps;
    try {
      let iteration = ledger.snapshot.iteration;
      while (!this.aborted && iteration < AGENT_MAX_ITERATIONS) {
        iteration++;
        ledger.setPhase('deciding', iteration);
        ledger.compact(LEDGER_COMPACT_AFTER);

        const action = await this.decideWithRepair();
        if (!action) return; // deferred to user or aborted

        if (action.action === 'finish') {
          const summary = String(action.args.summary ?? action.thought);
          ledger.append({ type: 'finish', summary, at: Date.now() });
          ledger.setPhase('finished');
          return;
        }

        if (action.action === 'ask_user') {
          const question = String(action.args.question ?? 'What should I do next?');
          const reply = await this.waitForUser(question);
          if (this.aborted) return;
          ledger.append({ type: 'user_reply', text: reply, at: Date.now() });
          continue;
        }

        const tool = this.deps.tools.find(t => t.name === action.action);
        if (!tool) {
          ledger.append({
            type: 'observation',
            tool: action.action,
            ok: false,
            text: `Unknown tool "${action.action}". Use one of the documented tools.`,
            at: Date.now(),
          });
          continue;
        }

        // Low confidence → the model itself is unsure. Defer, don't act.
        if (action.confidence < 0.4) {
          const reply = await this.waitForUser(
            `I'm not confident about my next step (${action.action}): "${action.thought}" — should I proceed?`
          );
          if (this.aborted) return;
          ledger.append({ type: 'user_reply', text: reply, at: Date.now() });
          continue;
        }

        if (tool.safetyTier === 'human_approval') {
          const approved = await this.waitForApproval(action, tool);
          if (this.aborted) return;
          ledger.append({
            type: 'approval_result',
            tool: tool.name,
            approved,
            at: Date.now(),
          });
          if (!approved) continue; // denial is an observation, not an exception
        }

        ledger.setPhase('acting', iteration);
        await this.executeTool(tool, action);
      }

      if (!this.aborted && ledger.snapshot.phase !== 'finished') {
        ledger.append({
          type: 'finish',
          summary: `Stopped after ${AGENT_MAX_ITERATIONS} steps (safety cap).`,
          at: Date.now(),
        });
        ledger.setPhase('finished');
      }
    } catch (err) {
      ledger.append({
        type: 'note',
        severity: 'danger',
        text: `Agent error: ${(err as Error).message}`,
        at: Date.now(),
      });
      ledger.setPhase('error');
    } finally {
      this.running = false;
    }
  }

  /** One decide turn with the ≤2-retry JSON repair path (plan §2). */
  private async decideWithRepair(): Promise<AgentAction | null> {
    const { backend, ledger, onThought } = this.deps;
    for (let attempt = 0; attempt <= AGENT_MAX_REPAIRS; attempt++) {
      if (this.aborted) return null;
      const messages = buildMessages(ledger.snapshot, this.systemPrompt);
      const streamer = new ThoughtStreamer();
      const result = await backend.decide(messages, token => {
        const fragment = streamer.push(token);
        if (fragment) onThought?.(fragment);
      });
      const parsed = parseAction(result.text);
      if (parsed.ok) {
        ledger.append({
          type: 'decide',
          action: parsed.action,
          tokensPerSecond: result.tokensPerSecond,
          at: Date.now(),
        });
        this.checkRedFlags(parsed.action.thought);
        return parsed.action;
      }
      ledger.append({
        type: 'repair',
        attempt: attempt + 1,
        error: parsed.error,
        at: Date.now(),
      });
    }
    // Repairs exhausted → defer to the human (deferral boundary).
    const reply = await this.waitForUser(
      'I could not produce a valid next step. Tell me what to do, or say "stop".'
    );
    if (this.aborted) return null;
    this.deps.ledger.append({ type: 'user_reply', text: reply, at: Date.now() });
    if (/^\s*stop\b/i.test(reply)) {
      this.deps.ledger.append({ type: 'finish', summary: 'Stopped by user.', at: Date.now() });
      this.deps.ledger.setPhase('finished');
      return null;
    }
    return this.decideWithRepair();
  }

  private async executeTool(tool: ToolSpec, action: AgentAction): Promise<void> {
    const { ledger } = this.deps;
    try {
      const text = await tool.execute(action.args);
      ledger.append({ type: 'observation', tool: tool.name, ok: true, text, at: Date.now() });
      this.checkRedFlags(text);
    } catch (err) {
      // Tool failure is an observation the model plans around — not a crash.
      ledger.append({
        type: 'observation',
        tool: tool.name,
        ok: false,
        text: (err as Error).message,
        at: Date.now(),
      });
    }
  }

  private checkRedFlags(text: string): void {
    for (const flag of RED_FLAGS) {
      if (flag.pattern.test(text)) {
        this.deps.ledger.append({
          type: 'note',
          severity: 'danger',
          text: flag.note,
          at: Date.now(),
        });
        return;
      }
    }
  }

  private waitForApproval(action: AgentAction, tool: ToolSpec): Promise<boolean> {
    this.deps.ledger.append({
      type: 'approval_request',
      tool: tool.name,
      args: action.args,
      reason: action.thought,
      at: Date.now(),
    });
    this.deps.ledger.setPhase('awaiting_approval');
    return new Promise<boolean>(resolve => {
      this.approvalResolver = (approved: boolean) => {
        this.approvalResolver = null;
        resolve(approved);
      };
    });
  }

  private waitForUser(question: string): Promise<string> {
    this.deps.ledger.append({ type: 'ask_user', question, at: Date.now() });
    this.deps.ledger.setPhase('awaiting_user');
    return new Promise<string>(resolve => {
      this.userReplyResolver = (reply: string) => {
        this.userReplyResolver = null;
        resolve(reply);
      };
    });
  }
}
