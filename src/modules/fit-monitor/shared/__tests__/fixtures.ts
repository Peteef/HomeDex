import type { Entry, ShownUser, StatusAnswer } from '../api.ts';

export const TODAY = '2026-12-08';

export const ROUTES = {
  status: 'GET /api/m/fit-monitor/status',
  users: 'GET /api/m/fit-monitor/users',
  ownEntries: 'GET /api/m/fit-monitor/entries',
  robinEntries: 'GET /api/m/fit-monitor/entries?account=2',
  putNewest: 'PUT /api/m/fit-monitor/entries/2026-12-08',
  deleteNewest: 'DELETE /api/m/fit-monitor/entries/2026-12-08',
} as const;

export const ALEX: ShownUser = { id: 1, username: 'Alex', isYou: true, colour: 1 };
export const ROBIN: ShownUser = { id: 2, username: 'Robin', isYou: false, colour: 2 };

export const NEWEST: Entry = {
  date: '2026-12-08',
  weightKg: 112.4,
  note: 'After the run',
  changeKg: -0.4,
};

export const OLDEST: Entry = { date: '2026-12-01', weightKg: 112.8, note: null, changeKg: null };

export const ROBIN_ENTRY: Entry = {
  date: '2026-12-05',
  weightKg: 64.2,
  note: 'Morning',
  changeKg: null,
};

export const STATUS: StatusAnswer = {
  today: TODAY,
  lastEntryOn: NEWEST.date,
  daysSinceLastEntry: 0,
  reminderDue: false,
};
