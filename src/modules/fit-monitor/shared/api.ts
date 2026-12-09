import type { Period } from './periods.ts';

export interface ShownUser {
  id: number;
  username: string;
  isYou: boolean;
  colour: number;
}

export interface Entry {
  date: string;
  weightKg: number;
  note: string | null;
  changeKg: number | null;
}

export interface EntriesAnswer {
  today: string;
  user: ShownUser;
  entries: Entry[];
}

export interface DatedWeight {
  date: string;
  weightKg: number;
}

export interface Stats {
  latest: DatedWeight;
  first: DatedWeight;
  changeKg: number;
  changePercent: number;
  averagePerMonthKg: number | null;
  lowest: DatedWeight;
  highest: DatedWeight;
}

export interface ChartUser extends ShownUser {
  partnerSlot: number | null;
  entries: Entry[];
  trend: DatedWeight[];
  stats: Stats | null;
  lastEntryOn: string | null;
  daysSinceLastEntry: number | null;
}

export interface ChartAnswer {
  today: string;
  period: { key: Period; from: string; to: string };
  users: ChartUser[];
}

export interface StatusAnswer {
  today: string;
  lastEntryOn: string | null;
  daysSinceLastEntry: number | null;
  reminderDue: boolean;
}

export interface ImportRow {
  date: string;
  weightKg: number;
  note: string | null;
}

export interface ImportAnswer {
  added: number;
  replaced: number;
  unchanged: number;
}
