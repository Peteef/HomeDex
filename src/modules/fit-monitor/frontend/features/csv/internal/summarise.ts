import type { Entry, ImportRow } from '../../../../shared/api.ts';
import type { EntriesCsvReading, ImportCounts } from '../types.ts';
import type { RowCheck } from './checkRow.ts';

type RowOutcome = keyof ImportCounts;

interface ComparedRow {
  row: ImportRow;
  outcome: RowOutcome;
}

const isSameEntry = (entry: Entry, row: ImportRow): boolean =>
  entry.weightKg === row.weightKg && entry.note === row.note;

const outcomeOf = (entry: Entry | undefined, row: ImportRow): RowOutcome => {
  if (entry === undefined) {
    return 'added';
  }

  return isSameEntry(entry, row) ? 'unchanged' : 'replaced';
};

const countOf = (compared: ComparedRow[], outcome: RowOutcome): number =>
  compared.filter((row) => row.outcome === outcome).length;

const isChange = ({ outcome }: ComparedRow): boolean => outcome !== 'unchanged';

export const summarise = (checks: RowCheck[], ownEntries: Entry[]): EntriesCsvReading => {
  const entriesByDate = new Map(ownEntries.map((entry) => [entry.date, entry]));

  const compared = checks
    .flatMap((check) => (check.ok ? [check.value] : []))
    .map((row) => ({
      row,
      outcome: outcomeOf(entriesByDate.get(row.date), row),
    }));

  return {
    rows: compared.filter(isChange).map(({ row }) => row),
    counts: {
      added: countOf(compared, 'added'),
      replaced: countOf(compared, 'replaced'),
      unchanged: countOf(compared, 'unchanged'),
    },
    errors: checks.flatMap((check) => (check.ok ? [] : [check.error])),
  };
};
