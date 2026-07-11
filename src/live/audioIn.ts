// Microphone capture for the Live session: 16 kHz PCM16 mono chunks, base64,
// exactly what BidiGenerateContent's realtimeInput.audio expects.
import LiveAudioStream from 'react-native-live-audio-stream';
import { LIVE_AUDIO_IN_RATE } from '../config';

let capturing = false;
let listenerAttached = false;
let onChunkRef: ((base64Chunk: string) => void) | null = null;

export const audioIn = {
  start(onChunk: (base64Chunk: string) => void): void {
    onChunkRef = onChunk;
    if (!listenerAttached) {
      // The lib keeps a single global listener; attach once and route through
      // the ref so start/stop cycles don't stack handlers.
      LiveAudioStream.on('data', chunk => {
        if (capturing) onChunkRef?.(chunk);
      });
      listenerAttached = true;
    }
    LiveAudioStream.init({
      sampleRate: LIVE_AUDIO_IN_RATE,
      channels: 1,
      bitsPerSample: 16,
      audioSource: 6, // VOICE_RECOGNITION — clean speech, no AGC surprises
      bufferSize: 4096,
      wavFile: '',
    });
    capturing = true;
    LiveAudioStream.start();
  },

  stop(): void {
    capturing = false;
    try {
      LiveAudioStream.stop();
    } catch {}
  },

  get isCapturing(): boolean {
    return capturing;
  },
};
