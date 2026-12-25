import type { Tab } from './types';
import { computeSplit } from './split';

export interface Progress {
  payers: { id: string; name: string; cents: number; paid: boolean; status: 'waiting' | 'ticked' | 'bank' }[];
  owed: number; // what others owe the organiser in total
  paidBack: number;
  left: number;
  waiting: { id: string; name: string; cents: number }[];
  settled: boolean;
}

export function progressFor(tab: Tab): Progress {
  const r = computeSplit(tab);
  const payers = tab.people
    .filter((p) => !p.isMe)
    .map((p) => {
      const cents = r.shares.find((s) => s.personId === p.id)?.cents ?? 0;
      const status = tab.status[p.id] ?? 'waiting';
      return { id: p.id, name: p.name, cents, status, paid: status !== 'waiting' };
    })
    .filter((p) => p.cents > 0);
  const owed = payers.reduce((s, p) => s + p.cents, 0);
  const paidBack = payers.filter((p) => p.paid).reduce((s, p) => s + p.cents, 0);
  const waiting = payers.filter((p) => !p.paid);
  return { payers, owed, paidBack, left: owed - paidBack, waiting, settled: payers.length > 0 && waiting.length === 0 };
}

export function namesList(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.length} people`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso + 'T12:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-SG', { weekday: 'short', day: 'numeric', month: 'short' });
}
