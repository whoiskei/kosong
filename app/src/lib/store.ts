// The organiser's tabs and settings, kept in this browser. cloud.ts puts the friends' pages online.
import { useSyncExternalStore } from 'react';
import type { Settings, Tab } from './types';
import { sampleTab } from './sample';

const TABS_KEY = 'kosong.tabs.v1';
const SETTINGS_KEY = 'kosong.settings.v1';

type State = { tabs: Tab[]; settings: Settings | null };

function load(): State {
  let tabs: Tab[] = [];
  let settings: Settings | null = null;
  try {
    const raw = localStorage.getItem(TABS_KEY);
    tabs = raw ? JSON.parse(raw) : [sampleTab()];
  } catch {
    tabs = [sampleTab()];
  }
  try {
    settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
  } catch {
    settings = null;
  }
  return { tabs, settings };
}

let state: State = load();
const listeners = new Set<() => void>();

function commit(next: State) {
  state = next;
  localStorage.setItem(TABS_KEY, JSON.stringify(state.tabs));
  if (state.settings) localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
  listeners.forEach((l) => l());
}

export const store = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: () => state,
  saveSettings(s: Settings) {
    commit({ ...state, settings: s });
  },
  upsertTab(tab: Tab) {
    const exists = state.tabs.some((t) => t.id === tab.id);
    commit({ ...state, tabs: exists ? state.tabs.map((t) => (t.id === tab.id ? tab : t)) : [tab, ...state.tabs] });
  },
  updateTab(id: string, fn: (t: Tab) => Tab) {
    commit({ ...state, tabs: state.tabs.map((t) => (t.id === id ? fn(t) : t)) });
  },
  deleteTab(id: string) {
    commit({ ...state, tabs: state.tabs.filter((t) => t.id !== id) });
  },
  resetSample() {
    commit({ ...state, tabs: [sampleTab(), ...state.tabs.filter((t) => t.id !== 'sample-zichar')] });
  },
};

export const useStore = () => useSyncExternalStore(store.subscribe, store.get);

export const newId = () => Math.random().toString(36).slice(2, 10);
