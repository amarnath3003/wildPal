// Parse + validate the model's decide-turn output into an AgentAction.
// The GBNF grammar makes valid JSON overwhelmingly likely, but the repair
// path stays: quantized models running without grammar (fallback), and
// grammar-valid-but-semantically-wrong output (unknown tool, bad arg types).
import { z } from 'zod';
import type { AgentAction, ToolArgs } from './types';

const argValue = z.union([z.string(), z.number(), z.boolean(), z.array(z.string())]);

const actionSchema = z.object({
  thought: z.string().min(1),
  action: z.string().min(1),
  args: z.record(z.string(), argValue).default({}),
  confidence: z.number().min(0).max(1).catch(0.5),
});

export type ParseResult =
  | { ok: true; action: AgentAction }
  | { ok: false; error: string };

/** Extract the first balanced top-level {...} block from raw model text. */
export function extractJsonBlock(text: string): string | null {
  const start = text.indexOf('{');
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}

/** Conservative fixups for near-JSON from quantized models. */
function repairJsonText(block: string): string {
  return block
    .replace(/[“”]/g, '"') // smart double quotes
    .replace(/[‘’]/g, "'") // smart single quotes
    .replace(/,\s*([}\]])/g, '$1'); // trailing commas
}

export function parseAction(raw: string): ParseResult {
  const block = extractJsonBlock(raw);
  if (!block) {
    return { ok: false, error: 'No JSON object found in the reply.' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(block);
  } catch {
    try {
      parsed = JSON.parse(repairJsonText(block));
    } catch (err) {
      return { ok: false, error: `Invalid JSON: ${(err as Error).message}` };
    }
  }
  const result = actionSchema.safeParse(parsed);
  if (!result.success) {
    const issue = result.error.issues[0];
    return {
      ok: false,
      error: `Bad action shape at "${issue.path.join('.')}": ${issue.message}`,
    };
  }
  const { thought, action, args, confidence } = result.data;
  return {
    ok: true,
    action: { thought, action, args: args as ToolArgs, confidence },
  };
}

/**
 * Streams the "thought" field out of an incrementally-arriving JSON action so
 * the UI can show the model thinking live (plan §5.4). Grammar guarantees
 * "thought" is the first field.
 */
export class ThoughtStreamer {
  private buffer = '';
  private emitted = 0;
  private done = false;

  /** Feed a token; returns any newly-completed fragment of the thought text. */
  push(token: string): string {
    if (this.done) return '';
    this.buffer += token;
    const marker = this.buffer.indexOf('"thought"');
    if (marker === -1) return '';
    const open = this.buffer.indexOf('"', this.buffer.indexOf(':', marker) + 1);
    if (open === -1) return '';
    // Scan the string body for its (unescaped) closing quote.
    let end = -1;
    let escaped = false;
    for (let i = open + 1; i < this.buffer.length; i++) {
      const ch = this.buffer[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\') escaped = true;
      else if (ch === '"') {
        end = i;
        break;
      }
    }
    const bodyEnd = end === -1 ? this.buffer.length : end;
    const start = open + 1 + this.emitted;
    if (bodyEnd <= start) {
      if (end !== -1) this.done = true;
      return '';
    }
    const fragment = this.buffer.slice(start, bodyEnd);
    this.emitted += fragment.length;
    if (end !== -1) this.done = true;
    // Unescape the common cases for display only.
    return fragment.replace(/\\n/g, '\n').replace(/\\"/g, '"');
  }
}
