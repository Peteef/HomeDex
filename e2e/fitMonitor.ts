import type { Page, Route } from '@playwright/test';
import { E2E_SECOND_USER, E2E_USER, PROJECTS } from './fixtures.ts';
import { generatedSprite } from './partners.ts';

export const FIT_MONITOR_PATH = '/m/fit-monitor';
export const FIT_MONITOR_ENTRIES_PATH = `${FIT_MONITOR_PATH}/entries`;

const API_PATH = '/api/m/fit-monitor';
const TODAY = '2026-12-08';
const OTHER_USER_ID = 2;
const LATE_LAST_ENTRY_ON = '2026-11-30';
const DAYS_SINCE_LATE_ENTRY = 8;

export const SAMPLE_USERS = [
  { id: 1, username: E2E_USER.username, isYou: true, colour: 1, partnerSlot: null },
  {
    id: OTHER_USER_ID,
    username: E2E_SECOND_USER.username,
    isYou: false,
    colour: 2,
    partnerSlot: null,
  },
];

export const SAMPLE_ENTRIES = [
  { date: '2026-12-08', weightKg: 112.4, note: 'After the run', changeKg: -0.4 },
  { date: '2026-12-07', weightKg: 112.8, note: null, changeKg: 0.8 },
  {
    date: '2026-12-05',
    weightKg: 112,
    note: 'Late dinner with friends, then a long walk home through the park in the rain',
    changeKg: -1.2,
  },
  { date: '2026-12-01', weightKg: 113.2, note: null, changeKg: null },
];

export const SAMPLE_OTHER_ENTRIES = [
  { date: '2026-12-06', weightKg: 64.2, note: 'Morning', changeKg: -2.7 },
  { date: '2026-12-04', weightKg: 66.9, note: null, changeKg: 2.4 },
  { date: '2026-12-02', weightKg: 64.5, note: null, changeKg: null },
];

const SAMPLE_IMPORT_ANSWER = { added: 1, replaced: 0, unchanged: 1 };

const STATUS = {
  today: TODAY,
  lastEntryOn: TODAY,
  daysSinceLastEntry: 0,
  reminderDue: false,
};

const entriesOf = (url: URL) =>
  url.searchParams.get('account') === String(OTHER_USER_ID)
    ? { today: TODAY, user: SAMPLE_USERS[1], entries: SAMPLE_OTHER_ENTRIES }
    : { today: TODAY, user: SAMPLE_USERS[0], entries: SAMPLE_ENTRIES };

export const stubEntries = async (page: Page): Promise<void> => {
  let deletedDates: string[] = [];

  const answer = (route: Route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();

    const resource = url.pathname.slice(API_PATH.length);

    if (method === 'DELETE') {
      deletedDates = [...deletedDates, url.pathname.split('/').at(-1) ?? ''];
    }

    if (method === 'POST' && resource === '/entries/import') {
      return route.fulfill({ json: SAMPLE_IMPORT_ANSWER });
    }

    if (method !== 'GET') {
      return route.fulfill({ status: 204 });
    }

    const shown = entriesOf(url);

    const bodies: Record<string, unknown> = {
      '/status': STATUS,
      '/users': { users: SAMPLE_USERS },
      '/entries': {
        ...shown,
        entries: shown.entries.filter(({ date }) => !deletedDates.includes(date)),
      },
    };

    return route.fulfill({ json: bodies[resource] ?? {} });
  };

  await page.route(`**${API_PATH}/**`, answer);
};

const CHART_PERIOD_STARTS: Record<string, string> = {
  '1M': '2026-11-08',
  '3M': '2026-09-08',
  '6M': '2026-06-08',
  '1Y': '2025-12-08',
  All: '2026-12-01',
};

const PERIOD_WITHOUT_ENTRIES = '1M';
const TREND_ABOVE_WEIGHT_KG = 0.2;
const TENTHS_PER_KG = 10;

const CHART_USER_NAMES = ['Alex', 'Sam', 'Kim', 'Lee', 'Pat'];

type ChartWeight = [date: string, weightKg: number, note: string | null];

const changeSincePrevious = (weights: ChartWeight[], position: number): number | null => {
  const previous = weights[position - 1];
  const current = weights[position];

  if (previous === undefined || current === undefined) {
    return null;
  }

  return Math.round((current[1] - previous[1]) * TENTHS_PER_KG) / TENTHS_PER_KG;
};

const chartUser = (index: number, weights: ChartWeight[]) => ({
  id: index + 1,
  username: CHART_USER_NAMES[index],
  isYou: index === 0,
  colour: index + 1,
  partnerSlot: null,
  entries: weights.map(([date, weightKg, note], position) => ({
    date,
    weightKg,
    note,
    changeKg: changeSincePrevious(weights, position),
  })),
  trend: weights.map(([date, weightKg]) => ({
    date,
    weightKg: weightKg + TREND_ABOVE_WEIGHT_KG,
  })),
  stats: null,
  lastEntryOn: TODAY,
  daysSinceLastEntry: 0,
});

const CHART_USERS = [
  {
    ...chartUser(0, [
      ['2026-12-01', 113.2, null],
      ['2026-12-05', 115.1, null],
      ['2026-12-08', 112.4, 'After the run'],
    ]),
    stats: {
      latest: { date: '2026-12-08', weightKg: 112.4 },
      first: { date: '2026-12-01', weightKg: 113.2 },
      changeKg: -0.8,
      changePercent: -0.7,
      averagePerMonthKg: -2.5,
      lowest: { date: '2026-12-08', weightKg: 112.4 },
      highest: { date: '2026-12-05', weightKg: 115.1 },
    },
  },
  {
    ...chartUser(1, [
      ['2026-12-02', 61.8, null],
      ['2026-12-08', 64.2, 'Morning'],
    ]),
    stats: {
      latest: { date: '2026-12-08', weightKg: 64.2 },
      first: { date: '2026-12-02', weightKg: 61.8 },
      changeKg: 2.4,
      changePercent: 3.9,
      averagePerMonthKg: 12.2,
      lowest: { date: '2026-12-02', weightKg: 61.8 },
      highest: { date: '2026-12-08', weightKg: 64.2 },
    },
  },
  {
    ...chartUser(2, [
      ['2026-12-03', 80.1, null],
      ['2026-12-08', 79.6, null],
    ]),
    stats: {
      latest: { date: '2026-12-08', weightKg: 79.6 },
      first: { date: '2026-12-03', weightKg: 80.1 },
      changeKg: -0.5,
      changePercent: -0.6,
      averagePerMonthKg: -3,
      lowest: { date: '2026-12-08', weightKg: 79.6 },
      highest: { date: '2026-12-03', weightKg: 80.1 },
    },
  },
];

const LATE_CHART_USER = {
  ...chartUser(3, [
    ['2026-11-20', 70.4, null],
    [LATE_LAST_ENTRY_ON, 69.8, null],
  ]),
  stats: {
    latest: { date: LATE_LAST_ENTRY_ON, weightKg: 69.8 },
    first: { date: '2026-11-20', weightKg: 70.4 },
    changeKg: -0.6,
    changePercent: -0.9,
    averagePerMonthKg: -1.8,
    lowest: { date: LATE_LAST_ENTRY_ON, weightKg: 69.8 },
    highest: { date: '2026-11-20', weightKg: 70.4 },
  },
  lastEntryOn: LATE_LAST_ENTRY_ON,
  daysSinceLastEntry: DAYS_SINCE_LATE_ENTRY,
};

const NEVER_WEIGHED_IN_CHART_USER = {
  ...chartUser(4, []),
  lastEntryOn: null,
  daysSinceLastEntry: null,
};

const withoutEntriesInPeriod = <User>(user: User) => ({
  ...user,
  entries: [],
  trend: [],
  stats: null,
});

const chartOf =
  <User>(users: User[]) =>
  (period: string) => ({
    today: TODAY,
    period: { key: period, from: CHART_PERIOD_STARTS[period], to: TODAY },
    users: period === PERIOD_WITHOUT_ENTRIES ? users.map(withoutEntriesInPeriod) : users,
  });

const routeChart = async (page: Page, chartFor: (period: string) => object): Promise<void> => {
  await page.route(`**${API_PATH}/chart?**`, (route: Route) => {
    const period = new URL(route.request().url()).searchParams.get('period') ?? '';
    return route.fulfill({ json: chartFor(period) });
  });
};

export const stubDueReminder = async (page: Page): Promise<void> => {
  await page.route(`**${API_PATH}/status`, (route: Route) =>
    route.fulfill({
      json: {
        today: TODAY,
        lastEntryOn: LATE_LAST_ENTRY_ON,
        daysSinceLastEntry: DAYS_SINCE_LATE_ENTRY,
        reminderDue: true,
      },
    }),
  );
};

export const stubChart = (page: Page): Promise<void> => routeChart(page, chartOf(CHART_USERS));

const CARD_USERS = [...CHART_USERS, LATE_CHART_USER, NEVER_WEIGHED_IN_CHART_USER];

export const stubChartForCards = (page: Page): Promise<void> =>
  routeChart(page, chartOf(CARD_USERS));

export const stubNoWeights = async (page: Page): Promise<void> => {
  await routeChart(page, chartOf([NEVER_WEIGHED_IN_CHART_USER]));

  await page.route(`**${API_PATH}/entries`, (route: Route) =>
    route.fulfill({ json: { today: TODAY, user: SAMPLE_USERS[0], entries: [] } }),
  );
};

const PLACE_ART_FILES = '**/media/modules/fit-monitor/place-*.webp';

export const stubPlaceArt = async (page: Page): Promise<void> => {
  const art = await generatedSprite(page);

  await page.route(PLACE_ART_FILES, (route: Route) =>
    route.fulfill({ body: art, contentType: 'image/png' }),
  );
};

export const stubMissingPlaceArt = async (page: Page): Promise<void> => {
  await page.route(PLACE_ART_FILES, (route: Route) => route.fulfill({ status: 404 }));
};

const CARD_PARTNER_SLOTS: Record<string, number> = { Alex: 3, Sam: 7, Lee: 12 };

export const PARTNER_SLOTS_ON_CHART = Object.values(CARD_PARTNER_SLOTS);

const cardPartnerSlotOf = (username: string | undefined): number | null =>
  username === undefined ? null : (CARD_PARTNER_SLOTS[username] ?? null);

export const stubChartWithPartners = (page: Page): Promise<void> =>
  routeChart(
    page,
    chartOf(
      CARD_USERS.map((user) => ({
        ...user,
        partnerSlot: cardPartnerSlotOf(user.username),
      })),
    ),
  );

export interface StubbedPeriod {
  key: string;
  from: string;
  to: string;
}

export const stubOneUserChart = (page: Page, period: StubbedPeriod): Promise<void> =>
  routeChart(page, () => ({
    today: period.to,
    period,
    users: [
      chartUser(0, [
        [period.from, 62, null],
        [period.to, 78, null],
      ]),
    ],
  }));

const PROJECT_NAMES: string[] = Object.values(PROJECTS);

export interface EntryOnlyThisTestWrites {
  date: string;
  weight: string;
  otherWeight: string;
}

const YEAR_BEFORE_OTHER_ENTRIES = '2020';
const WEIGHT_TENS_OF_FIRST_PROJECT = 4;

export const entryOnlyThisTestWrites = (
  projectName: string,
  slot: number,
): EntryOnlyThisTestWrites => {
  const projectIndex = PROJECT_NAMES.indexOf(projectName);
  const monthOfProject = String(projectIndex + 1).padStart(2, '0');
  const weightTensOfProject = String(WEIGHT_TENS_OF_FIRST_PROJECT + projectIndex);

  return {
    date: `${YEAR_BEFORE_OTHER_ENTRIES}-${monthOfProject}-${String(slot).padStart(2, '0')}`,
    weight: `${weightTensOfProject}0.${String(slot)}`,
    otherWeight: `${weightTensOfProject}5.${String(slot)}`,
  };
};

export const saveEntry = async (page: Page, date: string, weightKg: number): Promise<void> => {
  await page.request.put(`${API_PATH}/entries/${date}`, { data: { weightKg, note: null } });
};

export const deleteEntry = async (page: Page, date: string): Promise<void> => {
  await page.request.delete(`${API_PATH}/entries/${date}`, { data: {} });
};

const daysBefore = (date: string, days: number): string => {
  const day = new Date(date);
  day.setUTCDate(day.getUTCDate() - days);
  return day.toISOString().slice(0, 'YYYY-MM-DD'.length);
};

export const makeLateToWeighIn = async (page: Page): Promise<void> => {
  const response = await page.request.get(`${API_PATH}/status`);
  const { today } = (await response.json()) as { today: string };
  await deleteEntry(page, today);
  await saveEntry(page, daysBefore(today, DAYS_SINCE_LATE_ENTRY), 80);
};
