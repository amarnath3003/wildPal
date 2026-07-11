// Gemini Live API session over a raw WebSocket (BidiGenerateContent, v1beta).
// No SDK: RN's WebSocket is all we need, and the message protocol is small.
//
// Client → server frames:
//   {setup: {...}}                                   (first frame)
//   {realtimeInput: {audio: {data, mimeType}}}       (mic chunks)
//   {realtimeInput: {video: {data, mimeType}}}       (camera frames)
//   {clientContent: {turns: [...], turnComplete}}    (typed text)
// Server → client frames (JSON, text or binary):
//   {setupComplete: {}}
//   {serverContent: {modelTurn: {parts: [{inlineData: {mimeType: 'audio/pcm...', data}}]},
//                    interrupted?, turnComplete?,
//                    inputTranscription?: {text}, outputTranscription?: {text}}}
//   {goAway: {...}}
import { LIVE_WS_HOST, LIVE_WS_PATH } from '../config';
import { audioOut } from './audioOut';

export type LiveState = 'idle' | 'connecting' | 'live' | 'closed' | 'error';

export interface TranscriptLine {
  role: 'you' | 'wildpal';
  text: string;
  final: boolean;
}

export interface LiveSessionCallbacks {
  onState: (state: LiveState, detail?: string) => void;
  onTranscript: (lines: TranscriptLine[]) => void;
  /** Model started/stopped speaking (drives the talking indicator). */
  onSpeaking?: (speaking: boolean) => void;
}

export interface LiveSessionOptions {
  apiKey: string;
  model: string;
  /** Persona + sensor snapshot + mission context, set once at connect. */
  systemInstruction: string;
}

export class LiveSession {
  private ws: WebSocket | null = null;
  private callbacks: LiveSessionCallbacks;
  private state: LiveState = 'idle';
  private transcript: TranscriptLine[] = [];
  private pendingInput = '';
  private pendingOutput = '';

  constructor(callbacks: LiveSessionCallbacks) {
    this.callbacks = callbacks;
  }

  get currentState(): LiveState {
    return this.state;
  }

  /** Finalized conversation lines — the Live→Gemma handoff payload. */
  get transcriptLines(): TranscriptLine[] {
    return this.transcript;
  }

  connect(options: LiveSessionOptions): void {
    if (this.ws) this.close();
    this.setState('connecting');
    const url = `${LIVE_WS_HOST}${LIVE_WS_PATH}?key=${encodeURIComponent(options.apiKey)}`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.send({
        setup: {
          model: options.model,
          generationConfig: {
            responseModalities: ['AUDIO'],
          },
          systemInstruction: { parts: [{ text: options.systemInstruction }] },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
      });
    };

    ws.onmessage = event => {
      void this.handleFrame(event.data);
    };

    ws.onerror = () => {
      this.setState('error', 'WebSocket error (no connection?)');
    };

    ws.onclose = event => {
      this.ws = null;
      if (this.state !== 'error') {
        this.setState('closed', event.reason || undefined);
      }
    };
  }

  sendAudioChunk(base64Pcm: string): void {
    this.send({
      realtimeInput: {
        audio: { data: base64Pcm, mimeType: 'audio/pcm;rate=16000' },
      },
    });
  }

  sendVideoFrame(base64Jpeg: string): void {
    this.send({
      realtimeInput: {
        video: { data: base64Jpeg, mimeType: 'image/jpeg' },
      },
    });
  }

  sendText(text: string): void {
    this.transcript.push({ role: 'you', text, final: true });
    this.callbacks.onTranscript([...this.transcript]);
    this.send({
      clientContent: {
        turns: [{ role: 'user', parts: [{ text }] }],
        turnComplete: true,
      },
    });
  }

  close(): void {
    const ws = this.ws;
    this.ws = null;
    audioOut.interrupt();
    if (ws) {
      try {
        ws.close();
      } catch {}
    }
    if (this.state !== 'error') this.setState('closed');
  }

  // ----------------------------------------------------------------- internals

  private send(payload: object): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  private async handleFrame(data: unknown): Promise<void> {
    let text: string;
    if (typeof data === 'string') {
      text = data;
    } else if (data instanceof ArrayBuffer) {
      text = utf8Decode(new Uint8Array(data));
    } else if (typeof Blob !== 'undefined' && data instanceof Blob) {
      text = await data.text();
    } else {
      return;
    }

    let message: Record<string, unknown>;
    try {
      message = JSON.parse(text) as Record<string, unknown>;
    } catch {
      return;
    }

    if (message.setupComplete !== undefined) {
      this.setState('live');
      return;
    }

    const server = message.serverContent as
      | {
          modelTurn?: { parts?: Array<{ inlineData?: { mimeType?: string; data?: string }; text?: string }> };
          interrupted?: boolean;
          turnComplete?: boolean;
          inputTranscription?: { text?: string };
          outputTranscription?: { text?: string };
        }
      | undefined;
    if (!server) return;

    if (server.interrupted) {
      audioOut.interrupt();
      this.callbacks.onSpeaking?.(false);
      this.finalizePending();
      return;
    }

    if (server.inputTranscription?.text) {
      this.pendingInput += server.inputTranscription.text;
      this.emitTranscript();
    }
    if (server.outputTranscription?.text) {
      this.pendingOutput += server.outputTranscription.text;
      this.emitTranscript();
    }

    const parts = server.modelTurn?.parts ?? [];
    for (const part of parts) {
      const inline = part.inlineData;
      if (inline?.data && inline.mimeType?.startsWith('audio/pcm')) {
        this.callbacks.onSpeaking?.(true);
        audioOut.playChunk(inline.data);
      }
    }

    if (server.turnComplete) {
      this.callbacks.onSpeaking?.(false);
      this.finalizePending();
    }
  }

  private finalizePending(): void {
    if (this.pendingInput.trim()) {
      this.transcript.push({ role: 'you', text: this.pendingInput.trim(), final: true });
      this.pendingInput = '';
    }
    if (this.pendingOutput.trim()) {
      this.transcript.push({ role: 'wildpal', text: this.pendingOutput.trim(), final: true });
      this.pendingOutput = '';
    }
    this.emitTranscript();
  }

  private emitTranscript(): void {
    const lines = [...this.transcript];
    if (this.pendingInput.trim()) lines.push({ role: 'you', text: this.pendingInput, final: false });
    if (this.pendingOutput.trim()) {
      lines.push({ role: 'wildpal', text: this.pendingOutput, final: false });
    }
    this.callbacks.onTranscript(lines);
  }

  private setState(state: LiveState, detail?: string): void {
    this.state = state;
    this.callbacks.onState(state, detail);
  }
}

function utf8Decode(bytes: Uint8Array): string {
  if (typeof TextDecoder !== 'undefined') return new TextDecoder().decode(bytes);
  // Minimal fallback: handles ASCII + 2/3-byte sequences (JSON payloads).
  let out = '';
  for (let i = 0; i < bytes.length; ) {
    const b = bytes[i];
    if (b < 0x80) {
      out += String.fromCharCode(b);
      i += 1;
    } else if (b < 0xe0) {
      out += String.fromCharCode(((b & 0x1f) << 6) | (bytes[i + 1] & 0x3f));
      i += 2;
    } else {
      out += String.fromCharCode(
        ((b & 0x0f) << 12) | ((bytes[i + 1] & 0x3f) << 6) | (bytes[i + 2] & 0x3f)
      );
      i += 3;
    }
  }
  return out;
}
