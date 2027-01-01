import type { Storage } from '#platform/backend';
import type { Entry, StatusAnswer } from '../../../shared/api.ts';
import { REMINDER_AFTER_DAYS } from '../../../shared/limits.ts';
import { entryRepository } from './internal/entryRepository.ts';
import type { AccountEntry } from './internal/entryRepository.ts';
import { validEntry } from './internal/validEntry.ts';
import type { EntryInput } from './internal/validEntry.ts';
import { withChanges } from './internal/weights.ts';

export type EntryStatus = Omit<StatusAnswer, 'today'>;

export interface EntriesService {
  list(accountId: number): Entry[];
  save(accountId: number, date: string, input: EntryInput): number;
  remove(accountId: number, date: string): void;
  status(accountId: number): EntryStatus;
  countOnBadge(accountId: number): number;
  accountIdsHavingEntries(): number[];
  storedOf(accountIds: number[]): AccountEntry[];
}

export interface EntriesServiceOptions {
  today: () => string;
}

const NO_ENTRY_STATUS: EntryStatus = {
  lastEntryOn: null,
  daysSinceLastEntry: null,
  reminderDue: false,
};

const daysFrom = (from: string, to: string): number =>
  Temporal.PlainDate.from(from).until(to, { largestUnit: 'day' }).days;

export const entriesService = (db: Storage, { today }: EntriesServiceOptions): EntriesService => {
  const entries = entryRepository(db);

  const list = (accountId: number): Entry[] => withChanges(entries.listOf(accountId)).toReversed();

  const save = (accountId: number, date: string, input: EntryInput): number =>
    entries.save(validEntry(accountId, date, input, today()));

  const remove = (accountId: number, date: string): void => {
    entries.removeOn(accountId, date);
  };

  const status = (accountId: number): EntryStatus => {
    const lastEntryOn = entries.newestDateOf(accountId);

    if (lastEntryOn === null) {
      return NO_ENTRY_STATUS;
    }

    // When today moves back, the newest entry can be after it.
    const daysSinceLastEntry = Math.max(0, daysFrom(lastEntryOn, today()));

    return {
      lastEntryOn,
      daysSinceLastEntry,
      reminderDue: daysSinceLastEntry >= REMINDER_AFTER_DAYS,
    };
  };

  const countOnBadge = (accountId: number): number => (status(accountId).reminderDue ? 1 : 0);

  const accountIdsHavingEntries = (): number[] => entries.accountIdsHavingEntries();

  const storedOf = (accountIds: number[]): AccountEntry[] => entries.listOfAccounts(accountIds);

  return {
    list,
    save,
    remove,
    status,
    countOnBadge,
    accountIdsHavingEntries,
    storedOf,
  };
};
