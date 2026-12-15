import type { Storage } from '#platform/backend';
import type { z } from 'zod';
import type { Entry, ImportAnswer, ImportRow, StatusAnswer } from '../../../shared/api.ts';
import { entryInputSchema, isEntryDate } from '../../../shared/entryInput.ts';
import { IMPORT_MAX_ROWS, REMINDER_AFTER_DAYS } from '../../../shared/limits.ts';
import { invalidEntry } from './errors.ts';
import { entryRepository } from './internal/entryRepository.ts';
import type { AccountEntry, NewEntry, StoredEntry } from './internal/entryRepository.ts';
import { toTenths, withChanges } from './internal/weights.ts';

export type EntryInput = z.input<typeof entryInputSchema>;

export type EntryStatus = Omit<StatusAnswer, 'today'>;

export interface EntriesService {
  list(accountId: number): Entry[];
  save(accountId: number, date: string, input: EntryInput): number;
  remove(accountId: number, date: string): void;
  importRows(accountId: number, rows: ImportRow[]): ImportAnswer;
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

type ImportOutcome = keyof ImportAnswer;

interface ClassifiedEntry {
  entry: NewEntry;
  outcome: ImportOutcome;
}

const isAfter = (date: string, other: string): boolean =>
  Temporal.PlainDate.compare(date, other) > 0;

const daysFrom = (from: string, to: string): number =>
  Temporal.PlainDate.from(from).until(to, { largestUnit: 'day' }).days;

const hasRepeatedDate = (entries: NewEntry[]): boolean =>
  new Set(entries.map(({ entryOn }) => entryOn)).size < entries.length;

const isSameEntry = (stored: StoredEntry, entry: NewEntry): boolean =>
  stored.weightTenths === entry.weightTenths && stored.note === entry.note;

const outcomeOf = (stored: StoredEntry | undefined, entry: NewEntry): ImportOutcome => {
  if (stored === undefined) {
    return 'added';
  }

  return isSameEntry(stored, entry) ? 'unchanged' : 'replaced';
};

const countOf = (classified: ClassifiedEntry[], outcome: ImportOutcome): number =>
  classified.filter((entry) => entry.outcome === outcome).length;

const isChange = ({ outcome }: ClassifiedEntry): boolean => outcome !== 'unchanged';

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

  const validEntry = (accountId: number, date: string, input: EntryInput): NewEntry => {
    requireEntryDate(date);
    const parsed = entryInputSchema.safeParse(input);

    if (!parsed.success) {
      throw invalidEntry('The weight or the note is not valid');
    }

    return {
      accountId,
      entryOn: date,
      weightTenths: toTenths(parsed.data.weightKg),
      note: parsed.data.note,
    };
  };

  const save = (accountId: number, date: string, input: EntryInput): number =>
    entries.save(validEntry(accountId, date, input));

  const validImport = (accountId: number, rows: ImportRow[]): NewEntry[] => {
    if (rows.length > IMPORT_MAX_ROWS) {
      throw invalidEntry(`The import has more than ${String(IMPORT_MAX_ROWS)} rows`);
    }

    const imported = rows.map((row) => validEntry(accountId, row.date, row));

    if (hasRepeatedDate(imported)) {
      throw invalidEntry('The import repeats a date');
    }

    return imported;
  };

  const importRows = (accountId: number, rows: ImportRow[]): ImportAnswer => {
    const imported = validImport(accountId, rows);

    return db.transaction(() => {
      const stored = new Map(entries.listOf(accountId).map((entry) => [entry.entryOn, entry]));

      const classified = imported.map((entry) => ({
        entry,
        outcome: outcomeOf(stored.get(entry.entryOn), entry),
      }));

      for (const { entry } of classified.filter(isChange)) {
        entries.save(entry);
      }

      return {
        added: countOf(classified, 'added'),
        replaced: countOf(classified, 'replaced'),
        unchanged: countOf(classified, 'unchanged'),
      };
    })();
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
    importRows,
    status,
    accountIdsHavingEntries,
    storedOf,
  };
};
