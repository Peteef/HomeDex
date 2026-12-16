import type { Storage } from '#platform/backend';
import type { ImportAnswer, ImportRow } from '../../../shared/api.ts';
import { IMPORT_MAX_ROWS } from '../../../shared/limits.ts';
import type { EntriesServiceOptions } from './entriesService.ts';
import { invalidEntry } from './errors.ts';
import { entryRepository } from './internal/entryRepository.ts';
import type { NewEntry } from './internal/entryRepository.ts';
import { planImport } from './internal/importPlan.ts';
import { validEntry } from './internal/validEntry.ts';

export interface EntriesImportService {
  importRows(accountId: number, rows: ImportRow[]): ImportAnswer;
}

const hasRepeatedDate = (entries: NewEntry[]): boolean =>
  new Set(entries.map(({ entryOn }) => entryOn)).size < entries.length;

export const entriesImportService = (
  db: Storage,
  { today }: EntriesServiceOptions,
): EntriesImportService => {
  const entries = entryRepository(db);

  const validImport = (accountId: number, rows: ImportRow[]): NewEntry[] => {
    if (rows.length > IMPORT_MAX_ROWS) {
      throw invalidEntry(`The import has more than ${String(IMPORT_MAX_ROWS)} rows`);
    }

    const day = today();
    const imported = rows.map((row) => validEntry(accountId, row.date, row, day));

    if (hasRepeatedDate(imported)) {
      throw invalidEntry('The import repeats a date');
    }

    return imported;
  };

  const importRows = (accountId: number, rows: ImportRow[]): ImportAnswer => {
    const imported = validImport(accountId, rows);

    return db.transaction(() => {
      const plan = planImport(entries.listOf(accountId), imported);

      for (const entry of plan.changes) {
        entries.save(entry);
      }

      return plan.answer;
    })();
  };

  return { importRows };
};
