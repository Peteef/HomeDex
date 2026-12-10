import type { Page, Route } from '@playwright/test';
import { E2E_SECOND_USER, E2E_USER, PROJECTS } from './fixtures.ts';

export const FIT_MONITOR_PATH = '/m/fit-monitor';
export const FIT_MONITOR_ENTRIES_PATH = `${FIT_MONITOR_PATH}/entries`;

const API_PATH = '/api/m/fit-monitor';
const TODAY = '2026-12-08';
const OTHER_USER_ID = 2;

export const SAMPLE_USERS = [
  { id: 1, username: E2E_USER.username, isYou: true, colour: 1 },
  { id: OTHER_USER_ID, username: E2E_SECOND_USER.username, isYou: false, colour: 2 },
];

// Newest first, as the API sends them: a note, a gain, a long note and a first entry.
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
  { date: '2026-12-06', weightKg: 64.2, note: 'Morning', changeKg: -0.3 },
  { date: '2026-12-02', weightKg: 64.5, note: null, changeKg: null },
];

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

// Fixed entries for the screen checks: every project shares one server and one user, so the real
// entries would change under parallel tests. A delete removes the entry from this page's list, so
// its undo notice stays, and other writes change nothing.
export const stubEntries = async (page: Page): Promise<void> => {
  let deletedDates: string[] = [];

  const answer = (route: Route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();

    if (method === 'DELETE') {
      deletedDates = [...deletedDates, url.pathname.split('/').at(-1) ?? ''];
    }

    if (method !== 'GET') {
      return route.fulfill({ status: 204 });
    }

    const resource = url.pathname.slice(API_PATH.length);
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

const PROJECT_NAMES: string[] = Object.values(PROJECTS);

export interface OwnedEntry {
  date: string;
  weight: string;
  otherWeight: string;
}

// Real-API tests share one server and one user, so each project and test owns one date, long
// before any other entry, and weights no other test uses: 40.n and 45.n for the first project,
// 50.n and 55.n for the second, and so on, with n the test's slot from 1 to 9.
export const ownedEntry = (projectName: string, slot: number): OwnedEntry => {
  const project = PROJECT_NAMES.indexOf(projectName);
  const tens = 4 + project;

  return {
    date: `2020-0${String(project + 1)}-0${String(slot)}`,
    weight: `${String(tens)}0.${String(slot)}`,
    otherWeight: `${String(tens)}5.${String(slot)}`,
  };
};

export const saveEntry = async (page: Page, date: string, weightKg: number): Promise<void> => {
  await page.request.put(`${API_PATH}/entries/${date}`, { data: { weightKg, note: null } });
};

export const deleteEntry = async (page: Page, date: string): Promise<void> => {
  await page.request.delete(`${API_PATH}/entries/${date}`, { data: {} });
};
