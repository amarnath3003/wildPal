// App-wide agent singleton: wires the on-device engine into the runtime.
// Lives outside React so missions survive screen unmounts; screens observe
// via hooks/useAgent.
import {
  AGENT_DECIDE_MAX_TOKENS,
  AGENT_TEMPERATURE,
} from '../config';
import { engine } from '../llm/engine';
import { isModelDownloaded } from '../llm/manager';
import { recommendedModel } from '../llm/modelSelect';
import { environment } from '../sensors/environment';
import { AgentRuntime, type RuntimeDeps } from './AgentRuntime';
import { ledger } from './ledger';
import { TOOLS } from './tools/registry';
import { DEMO_REPLIES, FakeBackend } from './testing';
import type { LLMBackend } from './types';

const thoughtListeners = new Set<(fragment: string) => void>();

export function onThought(listener: (fragment: string) => void): () => void {
  thoughtListeners.add(listener);
  return () => thoughtListeners.delete(listener);
}

const gemmaBackend: LLMBackend = {
  async decide(messages, onToken) {
    const result = await engine.agentTurn(
      messages,
      { maxTokens: AGENT_DECIDE_MAX_TOKENS, temperature: AGENT_TEMPERATURE },
      onToken
    );
    return { text: result.text, tokensPerSecond: result.stats.tokensPerSecond };
  },
};

// Held by reference: AgentRuntime keeps this exact object as `this.deps`, so
// mutating `runtimeDeps.backend` below swaps the live agent's brain without
// touching AgentRuntime.ts (demo mode / Phase 3c).
const runtimeDeps: RuntimeDeps = {
  backend: gemmaBackend,
  tools: TOOLS,
  ledger,
  getEnv: () => environment.snapshot(),
  onThought: fragment => {
    for (const listener of thoughtListeners) listener(fragment);
  },
};

export const agentRuntime = new AgentRuntime(runtimeDeps);

let demoMode = false;

export function isDemoMode(): boolean {
  return demoMode;
}

/** Rehearse the UI with a scripted mission — no model required. */
export function setDemoMode(enabled: boolean): void {
  demoMode = enabled;
  runtimeDeps.backend = enabled ? new FakeBackend(DEMO_REPLIES) : gemmaBackend;
}

export type ModelReadiness = 'missing' | 'loading' | 'ready';

/** Model must be downloaded (Home tab) before missions run. Demo mode needs none. */
export function modelReadiness(): ModelReadiness {
  if (demoMode) return 'ready';
  const model = recommendedModel();
  if (engine.activeModelId === model.id) return 'ready';
  return isModelDownloaded(model) ? 'loading' : 'missing';
}

/** Load the RAM-tier-recommended model into memory (idempotent, skipped in demo mode). */
export async function ensureModelLoaded(onProgress?: (pct: number) => void): Promise<void> {
  if (demoMode) return;
  const model = recommendedModel();
  if (!isModelDownloaded(model)) {
    throw new Error(`${model.name} ${model.quant} is not downloaded yet — get it on the Home tab.`);
  }
  await engine.load(model, onProgress);
}
