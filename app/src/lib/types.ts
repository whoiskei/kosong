import type { SplitInput } from './split';
import type { CloudInfo } from './cloud';

export type DrawingName = 'bowl' | 'kopi' | 'shuttlecock' | 'car' | 'groceries' | 'suitcase';

// bank = matched from a PayNow alert (not built yet; only the sample uses it)
export type PayStatus = 'waiting' | 'ticked' | 'bank';

export interface Tab extends SplitInput {
  id: string;
  name: string; // "Zi char, Friday"
  place: string; // "Hup Lee"
  date: string; // yyyy-mm-dd
  drawing: DrawingName;
  status: Record<string, PayStatus>; // personId -> status
  createdAt: number;
  sentAt?: number | null;
  cloud?: CloudInfo; // set once the friends' pages are saved online (short links)
}

export interface Settings {
  name: string;
  paynow: string; // as typed
}
