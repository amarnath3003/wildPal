// Central app configuration. The Gemini key comes from the build-time env
// (EXPO_PUBLIC_GEMINI_API_KEY in .env) and can be overridden at runtime via a
// paste-in field persisted to AsyncStorage (see state/appStore.ts).
import AsyncStorage from '@react-native-async-storage/async-storage';

export const GEMINI_LIVE_MODEL = 'models/gemini-3.1-flash-live-preview';
export const GEMINI_LIVE_TRANSLATE_MODEL = 'models/gemini-3.5-live-translate-preview';

export const LIVE_WS_HOST = 'wss://generativelanguage.googleapis.com';
export const LIVE_WS_PATH =
  '/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';

const KEY_STORAGE = 'wildpal.geminiApiKey';

export async function getGeminiApiKey(): Promise<string | null> {
  const stored = await AsyncStorage.getItem(KEY_STORAGE);
  if (stored && stored.trim().length > 0) return stored.trim();
  const env = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  return env && env.trim().length > 0 ? env.trim() : null;
}

export async function setGeminiApiKey(key: string): Promise<void> {
  await AsyncStorage.setItem(KEY_STORAGE, key.trim());
}

/** Audio formats fixed by the Live API. */
export const LIVE_AUDIO_IN_RATE = 16000; // mic → server, PCM16 mono
export const LIVE_AUDIO_OUT_RATE = 24000; // server → speaker, PCM16 mono

/** Camera frame cadence for the Live session. */
export const LIVE_FRAME_INTERVAL_MS = 1000;
export const LIVE_FRAME_QUALITY = 0.5;

/** Agent loop hard limits (see hackathon-plan.md §5). */
export const AGENT_MAX_ITERATIONS = 12;
export const AGENT_MAX_REPAIRS = 2;
export const AGENT_DECIDE_MAX_TOKENS = 160;
export const AGENT_TEMPERATURE = 0.2;
export const LEDGER_COMPACT_AFTER = 8;
export const AGENT_MIN_BATTERY_PCT = 10;
