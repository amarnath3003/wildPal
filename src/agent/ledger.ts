// Append-only mission ledger, persisted to AsyncStorage on every append —
// this is both the agent's memory and the kill-and-resume mechanism, and the
// handoff surface between the Live (cloud) and Gemma (local) brains.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AgentPhase, LedgerEvent } from './types';

const STORAGE_KEY = 'wildpal.mission.ledger';

export interface PersistedMission {
  mission: string | null;
  phase: AgentPhase;
  iteration: number;
  /** Older events already collapsed into a one-line-per-event summary. */
  compactedSummary: string | null;
  events: LedgerEvent[];
}

const EMPTY: PersistedMission = {
  mission: null,
  phase: 'idle',
  iteration: 0,
  compactedSummary: null,
  events: [],
};

type Listener = (state: PersistedMission) => void;

export class Ledger {
  private state: PersistedMission = { ...EMPTY, events: [] };
  private listeners = new Set<Listener>();
  private persistChain: Promise<void> = Promise.resolve();

  get snapshot(): PersistedMission {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  async load(): Promise<PersistedMission> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) this.state = JSON.parse(raw) as PersistedMission;
    } catch {
      this.state = { ...EMPTY, events: [] };
    }
    this.emit();
    return this.state;
  }

  startMission(mission: string): void {
    this.state = {
      mission,
      phase: 'sensing',
      iteration: 0,
      compactedSummary: null,
      events: [{ type: 'mission', text: mission, at: Date.now() }],
    };
    this.emit();
    this.persist();
  }

  append(event: LedgerEvent): void {
    this.state = { ...this.state, events: [...this.state.events, event] };
    this.emit();
    this.persist();
  }

  setPhase(phase: AgentPhase, iteration?: number): void {
    this.state = {
      ...this.state,
      phase,
      iteration: iteration ?? this.state.iteration,
    };
    this.emit();
    this.persist();
  }

  /**
   * Chunked compaction (plan §5.3): when the live tail grows past
   * `keepRecent * 2`, fold the oldest half into one-line summaries. Chunked —
   * not sliding — so the prompt prefix stays byte-stable between compactions
   * and llama.cpp's KV prefix cache keeps working.
   */
  compact(keepRecent: number): void {
    const { events } = this.state;
    if (events.length <= keepRecent * 2) return;
    const fold = events.slice(0, events.length - keepRecent);
    const keep = events.slice(events.length - keepRecent);
    const lines = fold.map(summarizeEvent).filter(Boolean);
    const prev = this.state.compactedSummary;
    this.state = {
      ...this.state,
      compactedSummary: [prev, ...lines].filter(Boolean).join('\n'),
      events: keep,
    };
    this.emit();
    this.persist();
  }

  clear(): void {
    this.state = { ...EMPTY, events: [] };
    this.emit();
    this.persist();
  }

  /** True when a killed-mid-mission session can be resumed. */
  get resumable(): boolean {
    const p = this.state.phase;
    return (
      this.state.mission !== null &&
      p !== 'idle' &&
      p !== 'finished' &&
      p !== 'aborted' &&
      p !== 'error'
    );
  }

  private emit(): void {
    for (const listener of this.listeners) listener(this.state);
  }

  private persist(): void {
    const snapshot = JSON.stringify(this.state);
    // Serialize writes so a fast append burst can't interleave.
    this.persistChain = this.persistChain
      .then(() => AsyncStorage.setItem(STORAGE_KEY, snapshot))
      .catch(() => {});
  }
}

export function summarizeEvent(event: LedgerEvent): string {
  switch (event.type) {
    case 'mission':
      return `mission: ${event.text}`;
    case 'handoff':
      return `handoff from ${event.from}: ${event.summary}`;
    case 'env':
      return '';
    case 'decide':
      return `did ${event.action.action}(${JSON.stringify(event.action.args)})`;
    case 'observation':
      return `${event.tool} ${event.ok ? 'ok' : 'FAILED'}: ${event.text.slice(0, 100)}`;
    case 'repair':
      return '';
    case 'approval_request':
      return `asked approval for ${event.tool}`;
    case 'approval_result':
      return `user ${event.approved ? 'approved' : 'denied'} ${event.tool}`;
    case 'ask_user':
      return `asked user: ${event.question}`;
    case 'user_reply':
      return `user said: ${event.text}`;
    case 'note':
      return event.severity === 'info' ? '' : `note: ${event.text}`;
    case 'finish':
      return `finished: ${event.summary}`;
  }
}

export const ledger = new Ledger();
