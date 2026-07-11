// Core contracts for the WildPal agent. Everything in agent/ is pure TS with
// no React and no llama.rn import — testable with a fake backend.

export type SafetyTier = 'safe' | 'human_approval';

/** Flat args only (plan §5.6): string/number/boolean or a string array. */
export type ToolArgValue = string | number | boolean | string[];
export type ToolArgs = Record<string, ToolArgValue>;

export interface ToolSpec {
  name: string;
  /** One line; rendered verbatim into the system prompt. */
  description: string;
  /** argName -> short doc, e.g. { items: 'string[] — checklist items to add' } */
  args: Record<string, string>;
  safetyTier: SafetyTier;
  /** Returns the observation text fed back to the model. Throw to signal failure. */
  execute: (args: ToolArgs) => Promise<string>;
}

export interface AgentAction {
  thought: string;
  action: string;
  args: ToolArgs;
  confidence: number;
}

export interface EnvironmentSnapshot {
  at: number;
  gps: {
    lat: number;
    lon: number;
    accuracyM: number | null;
    altitudeM: number | null;
    speedMps: number | null;
  } | null;
  headingDeg: number | null;
  pressureHpa: number | null;
  pressureTrend: 'rising' | 'falling' | 'steady' | 'unknown';
  batteryPct: number | null;
  charging: boolean | null;
  online: boolean;
  daylight: { sunriseIso: string; sunsetIso: string; minutesToSunset: number } | null;
}

export type LedgerEvent =
  | { type: 'mission'; text: string; at: number }
  | { type: 'handoff'; from: 'live' | 'agent'; summary: string; at: number }
  | { type: 'env'; text: string; at: number }
  | { type: 'decide'; action: AgentAction; tokensPerSecond: number; at: number }
  | { type: 'observation'; tool: string; ok: boolean; text: string; at: number }
  | { type: 'repair'; attempt: number; error: string; at: number }
  | { type: 'approval_request'; tool: string; args: ToolArgs; reason: string; at: number }
  | { type: 'approval_result'; tool: string; approved: boolean; at: number }
  | { type: 'ask_user'; question: string; at: number }
  | { type: 'user_reply'; text: string; at: number }
  | { type: 'note'; severity: 'info' | 'warn' | 'danger'; text: string; at: number }
  | { type: 'finish'; summary: string; at: number };

export type AgentPhase =
  | 'idle'
  | 'sensing'
  | 'deciding'
  | 'acting'
  | 'awaiting_approval'
  | 'awaiting_user'
  | 'finished'
  | 'aborted'
  | 'error';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  text: string;
}

/** Abstracts the on-device model so the agent core is testable without it. */
export interface LLMBackend {
  /** One decide turn. Must return the raw model text (ideally the action JSON). */
  decide(messages: ChatMessage[], onToken?: (token: string) => void): Promise<{
    text: string;
    tokensPerSecond: number;
  }>;
}
