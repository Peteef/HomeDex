import type { DevDataContext, ModuleDevData, Storage } from '#platform/backend';
import { entriesService, entryRepository } from '../domain/entries/index.ts';
import type { EntriesService } from '../domain/entries/index.ts';

const TENTHS_PER_KG = 10;
const START_MIN_KG = 60;
const START_MAX_KG = 100;
const TREND_MIN_KG_PER_DAY = -0.02;
const TREND_MAX_KG_PER_DAY = 0.01;
const WOBBLE_KG = 0.5;
const NOTE_CHANCE = 0.1;
const NOTES = ['Leg day', 'Birthday cake', 'Long walk', 'Late dinner', 'Rest day'];

interface MockPattern {
  count: number;
  stepDays: number;
  newestDaysAgo: number;
}

interface MockDay {
  date: string;
  daysFromFirst: number;
}

// The accounts take these in turn, in account id order. The first one ends more than a week ago,
// so its account is due for a reminder. Weights are random, so the chart looks like real data.
const MOCK_PATTERNS: readonly [MockPattern, ...MockPattern[]] = [
  { count: 365, stepDays: 1, newestDaysAgo: 8 },
  { count: 26, stepDays: 7, newestDaysAgo: 0 },
  { count: 60, stepDays: 1, newestDaysAgo: 1 },
];

const randomBetween = (min: number, max: number): number => min + Math.random() * (max - min);

const toOneDecimal = (kg: number): number => Math.round(kg * TENTHS_PER_KG) / TENTHS_PER_KG;

const mockDays = ({ count, stepDays, newestDaysAgo }: MockPattern, today: string): MockDay[] => {
  const oldestDaysAgo = newestDaysAgo + (count - 1) * stepDays;
  const oldest = Temporal.PlainDate.from(today).subtract({ days: oldestDaysAgo });

  return Array.from({ length: count }, (_, index) => ({
    date: oldest.add({ days: index * stepDays }).toString(),
    daysFromFirst: index * stepDays,
  }));
};

const randomNote = (): string | null => {
  if (Math.random() >= NOTE_CHANCE) {
    return null;
  }

  return NOTES[Math.floor(Math.random() * NOTES.length)] ?? null;
};

// A date that already has an entry is skipped, so its id never becomes a mock id and wipe keeps
// it.
const seedAccount = (
  entries: EntriesService,
  accountId: number,
  pattern: MockPattern,
  today: string,
): number[] => {
  const taken = new Set(entries.list(accountId).map(({ date }) => date));
  const startKg = randomBetween(START_MIN_KG, START_MAX_KG);
  const trendKgPerDay = randomBetween(TREND_MIN_KG_PER_DAY, TREND_MAX_KG_PER_DAY);

  const weightOn = (daysFromFirst: number): number =>
    toOneDecimal(startKg + trendKgPerDay * daysFromFirst + randomBetween(-WOBBLE_KG, WOBBLE_KG));

  return mockDays(pattern, today)
    .filter(({ date }) => !taken.has(date))
    .map(({ date, daysFromFirst }) =>
      entries.save(accountId, date, { weightKg: weightOn(daysFromFirst), note: randomNote() }),
    );
};

const patternAt = (index: number): MockPattern =>
  MOCK_PATTERNS[index % MOCK_PATTERNS.length] ?? MOCK_PATTERNS[0];

const seed = ({ storage, today, accounts }: DevDataContext): number[] => {
  const entries = entriesService(storage, { today: () => today });

  return accounts
    .toSorted((first, second) => first.id - second.id)
    .flatMap(({ id }, index) => seedAccount(entries, id, patternAt(index), today));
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
