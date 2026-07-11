// App-wide persisted state that the agent's tools act on and the screens
// render: waypoints, checklists, journal, emergency contacts, navigation
// target. Tiny observable store — subscribe via the useAppState hook.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export interface Waypoint {
  id: string;
  name: string;
  lat: number;
  lon: number;
  createdAt: number;
}

export interface ChecklistItem {
  text: string;
  done: boolean;
}

export interface JournalEntry {
  at: number;
  text: string;
}

export interface Contact {
  name: string;
  phone: string;
}

export interface AppState {
  waypoints: Waypoint[];
  checklists: Record<string, ChecklistItem[]>;
  journal: JournalEntry[];
  contacts: Contact[];
  /** Waypoint id currently navigated to (bearing card target). */
  navigationTargetId: string | null;
  /** Emergency strobe/siren active (EmergencyScreen renders it). */
  sosActive: boolean;
}

const STORAGE_KEY = 'wildpal.appstate';

const DEFAULT_STATE: AppState = {
  waypoints: [],
  checklists: {},
  journal: [],
  contacts: [{ name: 'Emergency contact (edit me)', phone: '112' }],
  navigationTargetId: null,
  sosActive: false,
};

let state: AppState = { ...DEFAULT_STATE };
const listeners = new Set<() => void>();
let persistChain: Promise<void> = Promise.resolve();

function emitAndPersist(): void {
  for (const l of listeners) l();
  const snapshot = JSON.stringify(state);
  persistChain = persistChain
    .then(() => AsyncStorage.setItem(STORAGE_KEY, snapshot))
    .catch(() => {});
}

export const appStore = {
  get state(): AppState {
    return state;
  },

  async load(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) state = { ...DEFAULT_STATE, ...(JSON.parse(raw) as Partial<AppState>) };
    } catch {}
    for (const l of listeners) l();
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  addWaypoint(name: string, lat: number, lon: number): Waypoint {
    const wp: Waypoint = {
      id: `wp-${Date.now()}-${state.waypoints.length}`,
      name,
      lat,
      lon,
      createdAt: Date.now(),
    };
    state = { ...state, waypoints: [...state.waypoints, wp] };
    emitAndPersist();
    return wp;
  },

  removeWaypoint(id: string): void {
    state = {
      ...state,
      waypoints: state.waypoints.filter(w => w.id !== id),
      navigationTargetId: state.navigationTargetId === id ? null : state.navigationTargetId,
    };
    emitAndPersist();
  },

  setNavigationTarget(id: string | null): void {
    state = { ...state, navigationTargetId: id };
    emitAndPersist();
  },

  addChecklistItems(checklist: string, items: string[]): void {
    const existing = state.checklists[checklist] ?? [];
    const additions = items
      .filter(text => !existing.some(i => i.text.toLowerCase() === text.toLowerCase()))
      .map(text => ({ text, done: false }));
    state = {
      ...state,
      checklists: { ...state.checklists, [checklist]: [...existing, ...additions] },
    };
    emitAndPersist();
  },

  toggleChecklistItem(checklist: string, index: number): void {
    const items = state.checklists[checklist];
    if (!items || !items[index]) return;
    const next = items.map((item, i) => (i === index ? { ...item, done: !item.done } : item));
    state = { ...state, checklists: { ...state.checklists, [checklist]: next } };
    emitAndPersist();
  },

  addJournalEntry(text: string): void {
    state = { ...state, journal: [...state.journal, { at: Date.now(), text }] };
    emitAndPersist();
  },

  setContacts(contacts: Contact[]): void {
    state = { ...state, contacts };
    emitAndPersist();
  },

  setSos(active: boolean): void {
    state = { ...state, sosActive: active };
    emitAndPersist();
  },
};

export function useAppState(): AppState {
  return useSyncExternalStore(appStore.subscribe, () => state);
}
