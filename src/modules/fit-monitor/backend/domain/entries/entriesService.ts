import type { Storage } from '#platform/backend';
import type { z } from 'zod';
import type { Entry, StatusAnswer } from '../../../shared/api.ts';
import { entryInputSchema, isEntryDate } from '../../../shared/entryInput.ts';
import { REMINDER_AFTER_DAYS } from '../../../shared/limits.ts';
import { invalidEntry } from './errors.ts';
import { entryRepository } from './internal/entryRepository.ts';
import type { AccountEntry } from './internal/entryRepository.ts';
import { toTenths, withChanges } from './internal/weights.ts';

export type EntryInput = z.input<typeof entryInputSchema>;

export type EntryStatus = Omit<StatusAnswer, 'today'>;

export interface EntriesService {
  list(accountId: number): Entry[];
  save(accountId: number, date: string, input: EntryInput): number;
  remove(accountId: number, date: string): void;
  status(accountId: number): EntryStatus;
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

const isAfter = (date: string, other: string): boolean =>
  Temporal.PlainDate.compare(date, other) > 0;

const daysFrom = (from: string, to: string): number =>
  Temporal.PlainDate.from(from).until(to, { largestUnit: 'day' }).days;

export const entriesService = (db: Storage, { today }: EntriesServiceOptions): EntriesService => {
  const entries = entryRepository(db);

  const requireEntryDate = (date: string): void => {
    if (!isEntryDate(date)) {
      throw invalidEntry('The date is not a calendar date as YYYY-MM-DD');
    }

    if (isAfter(date, today())) {
      throw invalidEntry('The date is after today');
    }
  };

  const list = (accountId: number): Entry[] => withChanges(entries.listOf(accountId)).toReversed();

  const save = (accountId: number, date: string, input: EntryInput): number => {
    requireEntryDate(date);
    const parsed = entryInputSchema.safeParse(input);

    if (!parsed.success) {
      throw invalidEntry('The weight or the note is not valid');
    }

    return entries.save({
      accountId,
      entryOn: date,
      weightTenths: toTenths(parsed.data.weightKg),
      note: parsed.data.note,
    });
  };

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

  const accountIdsHavingEntries = (): number[] => entries.accountIdsHavingEntries();

  const storedOf = (accountIds: number[]): AccountEntry[] => entries.listOfAccounts(accountIds);

  return {
    list,
    save,
    remove,
    status,
    accountIdsHavingEntries,
    storedOf,
  };
};
