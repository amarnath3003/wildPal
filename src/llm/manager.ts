// Download manager — proven code carried over from gemma4-test/src/manager.ts,
// extended with the optional E2B vision projector (mmproj) download.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Directory, File, Paths } from 'expo-file-system';
import type { DownloadTask } from 'expo-file-system';
import {
  MODEL_CATALOG,
  E2B_MMPROJ,
  totalBytes,
  type CatalogModel,
  type ModelFileSpec,
} from './catalog';

// Size validation tolerance: a file counts as complete when it is within 1% of
// the expected byte size (guards against interrupted downloads left on disk,
// while tolerating small upstream re-uploads).
const SIZE_TOLERANCE = 0.01;

export type ModelStatus = 'none' | 'downloading' | 'ready';

export interface ModelState {
  status: ModelStatus;
  /** 0..1 while downloading */
  progress: number;
  error: string | null;
}

function modelsDir(): Directory {
  const dir = new Directory(Paths.document, 'models');
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

export function fileForSpec(spec: ModelFileSpec): File {
  return new File(modelsDir(), spec.filename);
}

function specComplete(spec: ModelFileSpec): boolean {
  const file = fileForSpec(spec);
  if (!file.exists) return false;
  return Math.abs(file.size - spec.bytes) <= spec.bytes * SIZE_TOLERANCE;
}

export function isModelDownloaded(model: CatalogModel): boolean {
  return model.files.every(specComplete);
}

export function isMmprojDownloaded(): boolean {
  return specComplete(E2B_MMPROJ);
}

/** Local filesystem path (no file:// scheme) for llama.rn. */
export function modelPath(model: CatalogModel, kind: 'model' | 'mmproj' = 'model'): string {
  const spec = model.files.find(f => f.kind === kind);
  if (!spec) throw new Error(`Model ${model.id} has no ${kind} file`);
  return fileForSpec(spec).uri.replace(/^file:\/\//, '');
}

export function mmprojPath(): string {
  return fileForSpec(E2B_MMPROJ).uri.replace(/^file:\/\//, '');
}

/** Download a list of file specs under one progress id. */
interface DownloadTarget {
  id: string;
  files: ModelFileSpec[];
}

function targetFor(model: CatalogModel): DownloadTarget {
  return { id: model.id, files: model.files };
}

export const MMPROJ_TARGET: DownloadTarget = { id: 'e2b-mmproj', files: [E2B_MMPROJ] };

export function useModelManager() {
  const [states, setStates] = useState<Record<string, ModelState>>({});
  const tasksRef = useRef<Record<string, DownloadTask | null>>({});
  const cancelledRef = useRef<Record<string, boolean>>({});

  const refresh = useCallback(() => {
    setStates(prev => {
      const next: Record<string, ModelState> = {};
      const targets = [...MODEL_CATALOG.map(targetFor), MMPROJ_TARGET];
      for (const target of targets) {
        const current = prev[target.id];
        // Never clobber an in-flight download's state from a disk scan.
        if (current?.status === 'downloading') {
          next[target.id] = current;
        } else {
          next[target.id] = {
            status: target.files.every(specComplete) ? 'ready' : 'none',
            progress: 0,
            error: current?.error ?? null,
          };
        }
      }
      return next;
    });
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const setTargetState = useCallback((id: string, patch: Partial<ModelState>) => {
    setStates(prev => {
      const current: ModelState = prev[id] ?? { status: 'none', progress: 0, error: null };
      return { ...prev, [id]: { ...current, ...patch } };
    });
  }, []);

  const downloadTarget = useCallback(
    async (target: DownloadTarget) => {
      if (tasksRef.current[target.id]) return; // already downloading
      cancelledRef.current[target.id] = false;
      setTargetState(target.id, { status: 'downloading', progress: 0, error: null });

      const total = target.files.reduce((sum, f) => sum + f.bytes, 0);
      let completedBytes = 0;

      try {
        for (const spec of target.files) {
          if (cancelledRef.current[target.id]) throw new Error('cancelled');
          if (specComplete(spec)) {
            completedBytes += spec.bytes;
            setTargetState(target.id, { progress: completedBytes / total });
            continue;
          }

          // Remove any stale partial file so the download starts clean.
          const file = fileForSpec(spec);
          if (file.exists) file.delete();

          const task = File.createDownloadTask(spec.url, file, {
            onProgress: ({ bytesWritten }) => {
              setTargetState(target.id, {
                status: 'downloading',
                progress: (completedBytes + bytesWritten) / total,
              });
            },
          });
          tasksRef.current[target.id] = task;
          const result = await task.downloadAsync();
          tasksRef.current[target.id] = null;
          if (result === null) throw new Error('cancelled');
          completedBytes += spec.bytes;
        }

        setTargetState(target.id, { status: 'ready', progress: 1, error: null });
      } catch (err) {
        tasksRef.current[target.id] = null;
        // Clean up whatever partial file the failed/cancelled download left.
        for (const spec of target.files) {
          const file = fileForSpec(spec);
          if (file.exists && !specComplete(spec)) {
            try {
              file.delete();
            } catch {}
          }
        }
        const message = (err as Error).message;
        const wasCancelled =
          cancelledRef.current[target.id] || message === 'cancelled' || message.includes('Abort');
        setTargetState(target.id, {
          status: 'none',
          progress: 0,
          error: wasCancelled ? null : message,
        });
      }
    },
    [setTargetState]
  );

  const download = useCallback(
    (model: CatalogModel) => downloadTarget(targetFor(model)),
    [downloadTarget]
  );
  const downloadMmproj = useCallback(() => downloadTarget(MMPROJ_TARGET), [downloadTarget]);

  const cancel = useCallback((id: string) => {
    cancelledRef.current[id] = true;
    const task = tasksRef.current[id];
    if (task) {
      try {
        task.cancel();
      } catch {}
    }
  }, []);

  const remove = useCallback(
    (model: CatalogModel) => {
      for (const spec of model.files) {
        const file = fileForSpec(spec);
        if (file.exists) {
          try {
            file.delete();
          } catch {}
        }
      }
      refresh();
    },
    [refresh]
  );

  return { states, refresh, download, downloadMmproj, cancel, remove };
}

export function availableDiskBytes(): number {
  try {
    return Paths.availableDiskSpace;
  } catch {
    return -1;
  }
}
