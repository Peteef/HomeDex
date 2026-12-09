import type { DevDataContext, ModuleDevData, Storage } from '#platform/backend';
import { entriesService, entryRepository } from '../domain/entries/index.ts';
import type { EntriesService } from '../domain/entries/index.ts';

const TENTHS_PER_KG = 10;
const WOBBLE_STEP = 2.3;
const NOTE_EVERY_DAYS = 10;
const NOTES = ['Leg day', 'Birthday cake', 'Long walk', 'Late dinner', 'Rest day'];

interface MockSeries {
  count: number;
  stepDays: number;
  newestDaysAgo: number;
  firstKg: number;
  lastKg: number;
  wobbleKg: number;
  hasNotes: boolean;
}

// One series per account, in account order. The first one ends more than a week ago, so its
// account is due for a reminder.
const MOCK_SERIES: readonly MockSeries[] = [
  {
    count: 365,
    stepDays: 1,
    newestDaysAgo: 8,
    firstKg: 96,
    lastKg: 88,
    wobbleKg: 0.6,
    hasNotes: true,
  },
  {
    count: 26,
    stepDays: 7,
    newestDaysAgo: 0,
    firstKg: 64,
    lastKg: 64,
    wobbleKg: 0.4,
    hasNotes: false,
  },
  {
    count: 60,
    stepDays: 1,
    newestDaysAgo: 1,
    firstKg: 77.5,
    lastKg: 78.5,
    wobbleKg: 0.3,
    hasNotes: false,
  },
];

const dateOf = (series: MockSeries, day: number, today: string): string =>
  Temporal.PlainDate.from(today)
    .subtract({ days: series.newestDaysAgo + (series.count - 1 - day) * series.stepDays })
    .toString();

const weightOf = (series: MockSeries, day: number): number => {
  const trendKg = series.firstKg + ((series.lastKg - series.firstKg) * day) / (series.count - 1);
  const wobbleKg = series.wobbleKg * Math.sin(day * WOBBLE_STEP);
  return Math.round((trendKg + wobbleKg) * TENTHS_PER_KG) / TENTHS_PER_KG;
};

const noteOf = (series: MockSeries, day: number): string | null => {
  if (!series.hasNotes || day % NOTE_EVERY_DAYS !== 0) {
    return null;
  }

  return NOTES[(day / NOTE_EVERY_DAYS) % NOTES.length] ?? null;
};

const seedSeries = (
  entries: EntriesService,
  accountId: number,
  series: MockSeries,
  today: string,
): number[] =>
  Array.from({ length: series.count }, (_, day) =>
    entries.save(accountId, dateOf(series, day, today), {
      weightKg: weightOf(series, day),
      note: noteOf(series, day),
    }),
  );

const seed = ({ storage, today, accounts }: DevDataContext): number[] => {
  const entries = entriesService(storage, { today: () => today });

  return MOCK_SERIES.flatMap((series, index) => {
    const account = accounts[index];
    return account === undefined ? [] : seedSeries(entries, account.id, series, today);
  });
};

const wipe = (storage: Storage, ids: readonly number[]): void => {
  const entries = entryRepository(storage);

  for (const id of ids) {
    entries.remove(id);
  }
};

export const devData: ModuleDevData = {
  seed,
  wipe,
};
