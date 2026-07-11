// llama.rn wrapper — proven pattern carried over from gemma4-test/src/engine.ts,
// extended with: (a) a raw agent-turn completion with a GBNF grammar that
// constrains output to the agent action JSON, and (b) optional vision (mmproj).
import {
  initLlama,
  releaseAllLlama,
  type LlamaContext,
  type RNLlamaOAICompatibleMessage,
} from 'llama.rn';
import { Platform } from 'react-native';
import { modelPath, mmprojPath, isMmprojDownloaded } from './manager';
import type { CatalogModel } from './catalog';

export interface GenerationStats {
  tokensPerSecond: number;
  tokens: number;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  text: string;
}

/**
 * GBNF grammar for the agent decide turn:
 *   {"thought":"...","action":"tool_name","args":{...},"confidence":0.85}
 * Constrains sampling so even the Q2 quant emits parseable JSON. Args values
 * are strings/numbers/booleans or one-level string arrays (flat args rule).
 */
export const ACTION_GRAMMAR = String.raw`
root ::= "{" ws "\"thought\"" ws ":" ws string ws "," ws "\"action\"" ws ":" ws name ws "," ws "\"args\"" ws ":" ws argsobj ws "," ws "\"confidence\"" ws ":" ws number ws "}"
name ::= "\"" [a-z_]+ "\""
argsobj ::= "{" ws ( argpair ( ws "," ws argpair )* )? ws "}"
argpair ::= string ws ":" ws argval
argval ::= string | number | boolean | strarray
strarray ::= "[" ws ( string ( ws "," ws string )* )? ws "]"
boolean ::= "true" | "false"
string ::= "\"" char* "\""
char ::= [^"\\\x00-\x1f] | "\\" (["\\bfnrt] | "u" [0-9a-fA-F] [0-9a-fA-F] [0-9a-fA-F] [0-9a-fA-F])
number ::= "-"? [0-9]+ ("." [0-9]+)?
ws ::= [ \t\n]*
`;

/**
 * Owns the single active llama.cpp context. Only one model is resident at a
 * time — phones do not have RAM for two.
 */
class LlamaEngine {
  private context: LlamaContext | null = null;
  private loadedModelId: string | null = null;
  private visionReady = false;
  private generating = false;

  get activeModelId(): string | null {
    return this.loadedModelId;
  }

  get hasVision(): boolean {
    return this.visionReady;
  }

  get isGenerating(): boolean {
    return this.generating;
  }

  async load(model: CatalogModel, onProgress?: (pct: number) => void): Promise<void> {
    if (this.loadedModelId === model.id && this.context) return;
    await this.unload();

    const context = await initLlama(
      {
        model: modelPath(model, 'model'),
        n_ctx: model.nCtx,
        n_batch: 512,
        // Metal on iOS. On Android llama.rn currently runs CPU-only.
        n_gpu_layers: Platform.OS === 'ios' ? 99 : 0,
        // big.LITTLE phones: stick to the 4 big cores.
        n_threads: 4,
        ctx_shift: true,
        use_mlock: false,
        use_mmap: true,
      },
      progress => onProgress?.(progress)
    );

    this.context = context;
    this.loadedModelId = model.id;
    this.visionReady = false;

    // Vision is best-effort: only if the projector has been downloaded and
    // the device survived loading the base weights. The mmproj is E2B's —
    // never attach it to E4B weights.
    if (model.id.includes('e2b') && isMmprojDownloaded()) {
      try {
        const ok = await context.initMultimodal({ path: mmprojPath(), use_gpu: false });
        this.visionReady = !!ok;
      } catch {
        this.visionReady = false;
      }
    }
  }

  async unload(): Promise<void> {
    const context = this.context;
    this.context = null;
    this.loadedModelId = null;
    this.visionReady = false;
    if (context) {
      try {
        await context.release();
      } catch {}
    }
  }

  /** Reset conversation state to avoid KV-cache contamination between missions. */
  async newConversation(): Promise<void> {
    if (this.context) {
      try {
        await this.context.clearCache();
      } catch {}
    }
  }

  /**
   * One agent decide turn. `messages` must be append-only across a mission so
   * llama.cpp's KV prefix cache skips re-processing everything except the
   * newest observation (hackathon-plan.md §5.2).
   */
  async agentTurn(
    messages: ChatMessage[],
    opts: { maxTokens: number; temperature: number; grammar?: boolean },
    onToken?: (token: string) => void
  ): Promise<{ text: string; stats: GenerationStats }> {
    const context = this.requireContext();
    this.generating = true;
    try {
      const result = await context.completion(
        {
          messages: messages.map(
            (m): RNLlamaOAICompatibleMessage => ({ role: m.role, content: m.text })
          ),
          jinja: true,
          n_predict: opts.maxTokens,
          temperature: opts.temperature,
          top_p: 0.9,
          ...(opts.grammar === false ? {} : { grammar: ACTION_GRAMMAR }),
        },
        data => {
          if (data.token) onToken?.(data.token);
        }
      );
      return {
        text: result.text ?? '',
        stats: {
          tokensPerSecond: result.timings?.predicted_per_second ?? 0,
          tokens: result.timings?.predicted_n ?? 0,
        },
      };
    } finally {
      this.generating = false;
    }
  }

  /** Free-form generation (first-aid explanations, summaries, photo analysis). */
  async generate(
    messages: ChatMessage[],
    opts: { maxTokens?: number; temperature?: number; imagePath?: string } = {},
    onToken?: (token: string) => void
  ): Promise<{ text: string; stats: GenerationStats }> {
    const context = this.requireContext();
    this.generating = true;
    try {
      const oaiMessages: RNLlamaOAICompatibleMessage[] = messages.map(m => {
        if (opts.imagePath && m.role === 'user' && m === messages[messages.length - 1]) {
          return {
            role: m.role,
            content: [
              { type: 'text', text: m.text },
              { type: 'image_url', image_url: { url: opts.imagePath } },
            ] as never,
          };
        }
        return { role: m.role, content: m.text };
      });
      const result = await context.completion(
        {
          messages: oaiMessages,
          jinja: true,
          n_predict: opts.maxTokens ?? 512,
          temperature: opts.temperature ?? 0.7,
          top_p: 0.9,
        },
        data => {
          if (data.token) onToken?.(data.token);
        }
      );
      return {
        text: result.text ?? '',
        stats: {
          tokensPerSecond: result.timings?.predicted_per_second ?? 0,
          tokens: result.timings?.predicted_n ?? 0,
        },
      };
    } finally {
      this.generating = false;
    }
  }

  async stop(): Promise<void> {
    if (this.context && this.generating) {
      try {
        await this.context.stopCompletion();
      } catch {}
    }
  }

  private requireContext(): LlamaContext {
    if (!this.context) throw new Error('No model loaded');
    if (this.generating) throw new Error('Generation already in progress');
    return this.context;
  }
}

export const engine = new LlamaEngine();

/** Belt-and-braces cleanup for app teardown. */
export async function releaseEverything(): Promise<void> {
  await engine.unload();
  try {
    await releaseAllLlama();
  } catch {}
}
