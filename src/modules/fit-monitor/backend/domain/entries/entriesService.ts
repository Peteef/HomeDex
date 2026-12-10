import type { Storage } from '#platform/backend';
import type { z } from 'zod';
import type { Entry, StatusAnswer } from '../../../shared/api.ts';
import { entryInputSchema, isEntryDate } from '../../../shared/entryInput.ts';
import { REMINDER_AFTER_DAYS } from '../../../shared/limits.ts';
import { invalidEntry } from './errors.ts';
import { entryRepository } from './internal/entryRepository.ts';
import type { AccountEntry, StoredEntry } from './internal/entryRepository.ts';

const TENTHS_PER_KG = 10;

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

const toTenths = (weightKg: number): number => Math.round(weightKg * TENTHS_PER_KG);

const toKg = (tenths: number): number => tenths / TENTHS_PER_KG;

const isAfter = (date: string, other: string): boolean =>
  Temporal.PlainDate.compare(date, other) > 0;

const daysFrom = (from: string, to: string): number =>
  Temporal.PlainDate.from(from).until(to, { largestUnit: 'day' }).days;

const withChanges = (stored: StoredEntry[]): Entry[] =>
  stored.map((entry, index) => {
    const previous = stored[index - 1];

    return {
      date: entry.entryOn,
      weightKg: toKg(entry.weightTenths),
      note: entry.note,
      changeKg: previous === undefined ? null : toKg(entry.weightTenths - previous.weightTenths),
    };
  });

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
