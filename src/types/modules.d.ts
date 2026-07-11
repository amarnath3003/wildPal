// Minimal typings for untyped native modules.
declare module 'react-native-live-audio-stream' {
  interface Options {
    sampleRate: number;
    channels: 1 | 2;
    bitsPerSample: 8 | 16;
    /** Android AudioSource; 6 = VOICE_RECOGNITION (best for speech). */
    audioSource?: number;
    bufferSize?: number;
    wavFile?: string;
  }
  const LiveAudioStream: {
    init(options: Options): void;
    start(): void;
    stop(): void;
    on(event: 'data', callback: (base64Chunk: string) => void): void;
  };
  export default LiveAudioStream;
}
