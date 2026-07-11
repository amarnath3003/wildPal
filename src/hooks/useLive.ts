// React glue for the Live session: lifecycle, mic wiring, sensor context in
// the system instruction, and the Live→Gemma ledger handoff on disconnect.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera } from 'expo-camera';
import { GEMINI_LIVE_MODEL, GEMINI_LIVE_TRANSLATE_MODEL, getGeminiApiKey } from '../config';
import { ledger } from '../agent/ledger';
import { formatEnv } from '../agent/promptBuilder';
import { environment } from '../sensors/environment';
import { audioIn } from '../live/audioIn';
import { LiveSession, type LiveState, type TranscriptLine } from '../live/LiveSession';

/** Assist = camera+voice companion; Translate = two-way voice interpreter. */
export type LiveMode = 'assist' | 'translate';

export interface UseLive {
  state: LiveState;
  detail: string | null;
  transcript: TranscriptLine[];
  speaking: boolean;
  mode: LiveMode;
  start: (mode?: LiveMode) => Promise<void>;
  stop: () => void;
  sendFrame: (base64Jpeg: string) => void;
  sendText: (text: string) => void;
}

function buildSystemInstruction(envText: string): string {
  const mission = ledger.snapshot.mission;
  return [
    'You are WildPal, a hands-free wilderness companion. The user is outdoors;',
    'you see their camera and hear their voice. Be concise and calm — short',
    'spoken answers, safety first. If you see a hazard the user has not',
    'mentioned (bad footing, weather, wildlife, inedible species), say so.',
    'Never bluff on safety-critical identification (mushrooms, berries,',
    'snakes): give your best assessment, your confidence, and the safe action.',
    '',
    `LIVE SENSOR DATA:\n${envText}`,
    mission ? `\nACTIVE MISSION: ${mission}` : '',
  ].join('\n');
}

function buildTranslateInstruction(): string {
  return [
    'You are WildPal Translate, a two-way live voice interpreter for someone in',
    'the wilderness who needs to communicate with a local or a rescuer.',
    'Interpret between English and the other spoken language you hear. When you',
    'hear English, immediately speak the meaning in the other language; when you',
    'hear the other language, speak it back in English. Translate faithfully and',
    'concisely and do not add commentary of your own. Be especially careful with',
    'safety-critical words: help, injured, water, danger, lost, hospital.',
  ].join('\n');
}

export function useLive(): UseLive {
  const [state, setState] = useState<LiveState>('idle');
  const [detail, setDetail] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [mode, setMode] = useState<LiveMode>('assist');
  const sessionRef = useRef<LiveSession | null>(null);

  const handoffToLedger = useCallback((lines: TranscriptLine[]) => {
    const finals = lines.filter(l => l.final);
    if (finals.length === 0) return;
    const summary = finals
      .slice(-12)
      .map(l => `${l.role === 'you' ? 'User' : 'WildPal'}: ${l.text}`)
      .join(' | ');
    ledger.append({ type: 'handoff', from: 'live', summary, at: Date.now() });
  }, []);

  const stop = useCallback(() => {
    audioIn.stop();
    const session = sessionRef.current;
    sessionRef.current = null;
    if (session) {
      handoffToLedger(session.transcriptLines);
      session.close();
    }
    setSpeaking(false);
  }, [handoffToLedger]);

  const start = useCallback(async (nextMode: LiveMode = 'assist') => {
    const apiKey = await getGeminiApiKey();
    if (!apiKey) {
      setState('error');
      setDetail('No Gemini API key. Set it on the Home tab.');
      return;
    }
    const mic = await Camera.requestMicrophonePermissionsAsync();
    if (!mic.granted) {
      setState('error');
      setDetail('Microphone permission is required for the live session.');
      return;
    }
    stop();
    setMode(nextMode);
    try {
      const session = new LiveSession({
        onState: (next, info) => {
          setState(next);
          setDetail(info ?? null);
          if (next === 'live') {
            audioIn.start(chunk => session.sendAudioChunk(chunk));
          }
          if (next === 'closed' || next === 'error') {
            audioIn.stop();
            setSpeaking(false);
          }
        },
        onTranscript: setTranscript,
        onSpeaking: setSpeaking,
      });
      sessionRef.current = session;
      setTranscript([]);
      const env = await environment.snapshot();
      session.connect({
        apiKey,
        model: nextMode === 'translate' ? GEMINI_LIVE_TRANSLATE_MODEL : GEMINI_LIVE_MODEL,
        systemInstruction:
          nextMode === 'translate' ? buildTranslateInstruction() : buildSystemInstruction(formatEnv(env)),
      });
    } catch (err) {
      setState('error');
      setDetail((err as Error).message || 'Could not start the live session.');
    }
  }, [stop]);

  const sendFrame = useCallback((base64Jpeg: string) => {
    sessionRef.current?.sendVideoFrame(base64Jpeg);
  }, []);

  const sendText = useCallback((text: string) => {
    sessionRef.current?.sendText(text);
  }, []);

  // Auto-teardown on unmount and on connectivity loss (the handoff moment).
  useEffect(() => {
    const unsubscribe = environment.subscribe(() => {
      if (!environment.isOnline && sessionRef.current) {
        setDetail('Signal lost — switching to the on-device brain.');
        stop();
      }
    });
    return () => {
      unsubscribe();
      stop();
    };
  }, [stop]);

  return { state, detail, transcript, speaking, mode, start, stop, sendFrame, sendText };
}
