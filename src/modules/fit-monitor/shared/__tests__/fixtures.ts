import type { ChartAnswer, ChartUser, Entry, ShownUser, Stats, StatusAnswer } from '../api.ts';

export const TODAY = '2026-12-08';

export const ROUTES = {
  status: 'GET /api/m/fit-monitor/status',
  users: 'GET /api/m/fit-monitor/users',
  ownEntries: 'GET /api/m/fit-monitor/entries',
  robinEntries: 'GET /api/m/fit-monitor/entries?account=2',
  putNewest: 'PUT /api/m/fit-monitor/entries/2026-12-08',
  deleteNewest: 'DELETE /api/m/fit-monitor/entries/2026-12-08',
  importEntries: 'POST /api/m/fit-monitor/entries/import',
  chart3M: 'GET /api/m/fit-monitor/chart?period=3M',
  chart1Y: 'GET /api/m/fit-monitor/chart?period=1Y',
  putPartner: 'PUT /api/m/fit-monitor/partner',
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

export const SAM: ShownUser = { id: 3, username: 'Sam', isYou: false, colour: 3 };

export const ALEX_STATS: Stats = {
  latest: { date: NEWEST.date, weightKg: 112.4 },
  first: { date: OLDEST.date, weightKg: 112.8 },
  changeKg: -0.4,
  changePercent: -0.4,
  averagePerMonthKg: -1.7,
  lowest: { date: NEWEST.date, weightKg: 112.4 },
  highest: { date: OLDEST.date, weightKg: 112.8 },
};

export const ROBIN_STATS: Stats = {
  latest: { date: ROBIN_ENTRY.date, weightKg: 64.2 },
  first: { date: ROBIN_ENTRY.date, weightKg: 64.2 },
  changeKg: 0,
  changePercent: 0,
  averagePerMonthKg: null,
  lowest: { date: ROBIN_ENTRY.date, weightKg: 64.2 },
  highest: { date: ROBIN_ENTRY.date, weightKg: 64.2 },
};

export const ALEX_ON_CHART: ChartUser = {
  ...ALEX,
  entries: [OLDEST, NEWEST],
  trend: [
    { date: OLDEST.date, weightKg: 112.8 },
    { date: NEWEST.date, weightKg: 112.6 },
  ],
  stats: ALEX_STATS,
  lastEntryOn: NEWEST.date,
  daysSinceLastEntry: 0,
  partnerSlot: null,
};

export const ROBIN_ON_CHART: ChartUser = {
  ...ROBIN,
  entries: [ROBIN_ENTRY],
  trend: [{ date: ROBIN_ENTRY.date, weightKg: 64.2 }],
  stats: ROBIN_STATS,
  lastEntryOn: ROBIN_ENTRY.date,
  daysSinceLastEntry: 3,
  partnerSlot: null,
};

export const ROBIN_TWICE_ON_CHART: ChartUser = {
  ...ROBIN_ON_CHART,
  entries: [{ ...ROBIN_ENTRY, date: OLDEST.date }, ROBIN_ENTRY],
  trend: [
    { date: OLDEST.date, weightKg: 64.2 },
    { date: ROBIN_ENTRY.date, weightKg: 64.4 },
  ],
};

export const SAM_WITHOUT_ENTRIES: ChartUser = {
  ...SAM,
  entries: [],
  trend: [],
  stats: null,
  lastEntryOn: null,
  daysSinceLastEntry: null,
  partnerSlot: null,
};

export const CHART: ChartAnswer = {
  today: TODAY,
  period: { key: '3M', from: '2026-09-08', to: TODAY },
  users: [ALEX_ON_CHART, ROBIN_ON_CHART],
};
