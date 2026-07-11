// Observe and drive the agent from screens.
import { useCallback, useEffect, useState } from 'react';
import { ledger, type PersistedMission } from '../agent/ledger';
import {
  agentRuntime,
  ensureModelLoaded,
  modelReadiness,
  onThought,
  type ModelReadiness,
} from '../agent/service';

export interface UseAgent {
  mission: PersistedMission;
  /** Live-streamed thought text for the entry currently being decided. */
  liveThought: string;
  readiness: ModelReadiness;
  loadProgress: number;
  pendingQuestion: string | null;
  pendingApprovalTool: string | null;
  busy: boolean;
  start: (missionText: string) => Promise<void>;
  resume: () => Promise<void>;
  approve: (approved: boolean) => void;
  reply: (text: string) => void;
  abort: () => Promise<void>;
  clear: () => void;
}

export function useAgent(): UseAgent {
  const [mission, setMission] = useState<PersistedMission>(ledger.snapshot);
  const [liveThought, setLiveThought] = useState('');
  const [readiness, setReadiness] = useState<ModelReadiness>(modelReadiness());
  const [loadProgress, setLoadProgress] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const unsubLedger = ledger.subscribe(state => {
      setMission(state);
      if (state.phase !== 'deciding') setLiveThought('');
    });
    const unsubThought = onThought(fragment => setLiveThought(prev => prev + fragment));
    return () => {
      unsubLedger();
      unsubThought();
    };
  }, []);

  const prepare = useCallback(async () => {
    setReadiness(modelReadiness());
    await ensureModelLoaded(pct => setLoadProgress(pct));
    setReadiness('ready');
  }, []);

  const start = useCallback(
    async (missionText: string) => {
      setBusy(true);
      try {
        await prepare();
        setLiveThought('');
        await agentRuntime.startMission(missionText);
      } finally {
        setBusy(false);
      }
    },
    [prepare]
  );

  const resume = useCallback(async () => {
    setBusy(true);
    try {
      await prepare();
      await agentRuntime.resume();
    } finally {
      setBusy(false);
    }
  }, [prepare]);

  const approve = useCallback((approved: boolean) => {
    agentRuntime.resolveApproval(approved);
  }, []);

  const reply = useCallback((text: string) => {
    agentRuntime.resolveUserReply(text);
  }, []);

  const abort = useCallback(async () => {
    await agentRuntime.abort();
  }, []);

  const clear = useCallback(() => {
    ledger.clear();
  }, []);

  const pendingApproval = agentRuntime.pendingApproval;

  return {
    mission,
    liveThought,
    readiness,
    loadProgress,
    pendingQuestion: mission.phase === 'awaiting_user' ? agentRuntime.pendingQuestion : null,
    pendingApprovalTool:
      mission.phase === 'awaiting_approval' && pendingApproval ? pendingApproval.tool.name : null,
    busy,
    start,
    resume,
    approve,
    reply,
    abort,
    clear,
  };
}
