// React wrappers over the imperative sensor service.
import { useEffect, useState } from 'react';
import type { EnvironmentSnapshot } from '../agent/types';
import { environment } from '../sensors/environment';

/** Periodically-refreshed environment snapshot for dashboards. */
export function useEnvironment(intervalMs = 5000): EnvironmentSnapshot | null {
  const [snapshot, setSnapshot] = useState<EnvironmentSnapshot | null>(null);

  useEffect(() => {
    let mounted = true;
    const refresh = async () => {
      const snap = await environment.snapshot();
      if (mounted) setSnapshot(snap);
    };
    void environment.start().then(refresh);
    const timer = setInterval(refresh, intervalMs);
    const unsubscribe = environment.subscribe(() => {
      // Sensor pushes are cheap to reflect immediately; the interval handles
      // the derived fields (daylight countdown).
    });
    return () => {
      mounted = false;
      clearInterval(timer);
      unsubscribe();
    };
  }, [intervalMs]);

  return snapshot;
}

/** Live online/offline flag — drives brain selection and the handoff banner. */
export function useConnectivity(): boolean {
  const [online, setOnline] = useState(environment.isOnline);
  useEffect(() => {
    const unsubscribe = environment.subscribe(() => setOnline(environment.isOnline));
    void environment.refreshNetwork().then(setOnline);
    return unsubscribe;
  }, []);
  return online;
}
