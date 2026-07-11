// Streaming PCM playback for the Live session (24 kHz PCM16 mono from the
// server) plus the synthesized SOS siren — both on react-native-audio-api's
// Web-Audio-shaped AudioContext, so no audio assets are needed.
import { AudioContext } from 'react-native-audio-api';
import type { AudioBufferSourceNode, OscillatorNode, GainNode } from 'react-native-audio-api';
import { LIVE_AUDIO_OUT_RATE } from '../config';
import { base64ToBytes, pcm16ToFloat32 } from '../utils/base64';

class PcmPlayer {
  private ctx: AudioContext | null = null;
  private nextStartTime = 0;
  private liveSources: AudioBufferSourceNode[] = [];

  private ensure(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext({ sampleRate: LIVE_AUDIO_OUT_RATE });
    return this.ctx;
  }

  /** Queue one base64 PCM16 chunk; chunks play back-to-back gap-free. */
  playChunk(base64Pcm: string): void {
    const ctx = this.ensure();
    const samples = pcm16ToFloat32(base64ToBytes(base64Pcm));
    if (samples.length === 0) return;
    const buffer = ctx.createBuffer(1, samples.length, LIVE_AUDIO_OUT_RATE);
    buffer.getChannelData(0).set(samples);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    const startAt = Math.max(ctx.currentTime + 0.03, this.nextStartTime);
    source.start(startAt);
    this.nextStartTime = startAt + buffer.duration;
    this.liveSources.push(source);
    if (this.liveSources.length > 64) this.liveSources.splice(0, 32);
  }

  /** Barge-in: the server said we were interrupted — kill queued audio now. */
  interrupt(): void {
    for (const source of this.liveSources) {
      try {
        source.stop();
      } catch {}
    }
    this.liveSources = [];
    this.nextStartTime = 0;
  }

  // ------------------------------------------------------------- SOS siren

  private sirenOsc: OscillatorNode | null = null;
  private sirenLfoTimer: ReturnType<typeof setInterval> | null = null;
  private sirenGain: GainNode | null = null;

  startSiren(): void {
    if (this.sirenOsc) return;
    const ctx = this.ensure();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    gain.gain.value = 0.6;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 700;
    osc.start();
    // Classic two-tone sweep, driven from JS to keep the node graph trivial.
    let high = false;
    this.sirenLfoTimer = setInterval(() => {
      high = !high;
      const now = ctx.currentTime;
      osc.frequency.setValueAtTime(high ? 700 : 500, now);
      osc.frequency.linearRampToValueAtTime(high ? 1000 : 700, now + 0.45);
    }, 500);
    this.sirenOsc = osc;
    this.sirenGain = gain;
  }

  stopSiren(): void {
    if (this.sirenLfoTimer) clearInterval(this.sirenLfoTimer);
    this.sirenLfoTimer = null;
    try {
      this.sirenOsc?.stop();
      this.sirenOsc?.disconnect();
      this.sirenGain?.disconnect();
    } catch {}
    this.sirenOsc = null;
    this.sirenGain = null;
  }
}

export const audioOut = new PcmPlayer();
