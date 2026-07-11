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
import { AgentRuntime } from './AgentRuntime';
import { ledger } from './ledger';
import { TOOLS } from './tools/registry';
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

export const agentRuntime = new AgentRuntime({
  backend: gemmaBackend,
  tools: TOOLS,
  ledger,
  getEnv: () => environment.snapshot(),
  onThought: fragment => {
    for (const listener of thoughtListeners) listener(fragment);
  },
});

export type ModelReadiness = 'missing' | 'loading' | 'ready';

/** Model must be downloaded (Home tab) before missions run. */
export function modelReadiness(): ModelReadiness {
  const model = recommendedModel();
  if (engine.activeModelId === model.id) return 'ready';
  return isModelDownloaded(model) ? 'loading' : 'missing';
}

/** Load the RAM-tier-recommended model into memory (idempotent). */
export async function ensureModelLoaded(onProgress?: (pct: number) => void): Promise<void> {
  const model = recommendedModel();
  if (!isModelDownloaded(model)) {
    throw new Error(`${model.name} ${model.quant} is not downloaded yet — get it on the Home tab.`);
  }
  await engine.load(model, onProgress);
}
