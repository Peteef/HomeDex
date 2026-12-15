import Papa from 'papaparse';
import type { Entry, ImportRow } from '../../../shared/api.ts';
import { isEntryDate } from '../../../shared/entryInput.ts';
import { invalid, readNote, readWeight, valid } from '../entries/index.ts';
import type { Reading } from '../entries/index.ts';
import type { CsvErrorReason, CsvRowError, EntriesCsvReading, ImportCounts } from './types.ts';

export interface ReadEntriesCsvOptions {
  today: string;
  ownEntries: Entry[];
}

type CsvRecord = Partial<Record<string, string>>;

type RowOutcome = keyof ImportCounts;

interface ReadRow {
  row: ImportRow;
  outcome: RowOutcome;
}

type RowReading = Reading<ReadRow, CsvRowError>;

const DATE_COLUMN = 'date';
const WEIGHT_COLUMN = 'weight';
const NOTE_COLUMN = 'note';
const HEADER_ROW = 1;
const FIRST_DATA_ROW = 2;

const MISSING_COLUMN: EntriesCsvReading = {
  rows: [],
  counts: { added: 0, replaced: 0, unchanged: 0 },
  errors: [{ row: HEADER_ROW, reason: 'missingColumn' }],
};

const WEIGHT_REASONS = {
  weightInvalid: 'badWeight',
  weightOutOfRange: 'outOfRange',
} as const satisfies Record<string, CsvErrorReason>;

const normalHeader = (header: string): string => header.trim().toLowerCase();

const cellOf = (record: CsvRecord, column: string): string => (record[column] ?? '').trim();

const isBlank = (record: CsvRecord): boolean =>
  Object.values(record).every((value) => (value ?? '').trim() === '');

const hasRequiredColumns = (columns: string[]): boolean =>
  columns.includes(DATE_COLUMN) && columns.includes(WEIGHT_COLUMN);

const rowNumberOf = (index: number): number => index + FIRST_DATA_ROW;

const isSameEntry = (entry: Entry, row: ImportRow): boolean =>
  entry.weightKg === row.weightKg && entry.note === row.note;

const outcomeOf = (entry: Entry | undefined, row: ImportRow): RowOutcome => {
  if (entry === undefined) {
    return 'added';
  }

  return isSameEntry(entry, row) ? 'unchanged' : 'replaced';
};

const countOf = (readings: RowReading[], outcome: RowOutcome): number =>
  readings.filter((reading) => reading.ok && reading.value.outcome === outcome).length;

const importedRowOf = (reading: RowReading): ImportRow[] =>
  reading.ok && reading.value.outcome !== 'unchanged' ? [reading.value.row] : [];

export const readEntriesCsv = (
  text: string,
  { today, ownEntries }: ReadEntriesCsvOptions,
): EntriesCsvReading => {
  const { data: records, meta } = Papa.parse<CsvRecord>(text, {
    header: true,
    transformHeader: normalHeader,
  });

  if (!hasRequiredColumns(meta.fields ?? [])) {
    return MISSING_COLUMN;
  }

  const entriesByDate = new Map(ownEntries.map((entry) => [entry.date, entry]));
  const dates = records.map((record) => cellOf(record, DATE_COLUMN));

  const readRecord = (record: CsvRecord, index: number): RowReading => {
    const fail = (reason: CsvErrorReason): RowReading =>
      invalid({ row: rowNumberOf(index), reason });

    const date = cellOf(record, DATE_COLUMN);

    if (!isEntryDate(date)) {
      return fail('badDate');
    }

    if (date > today) {
      return fail('futureDate');
    }

    const weight = readWeight(cellOf(record, WEIGHT_COLUMN));

    if (!weight.ok) {
      return fail(WEIGHT_REASONS[weight.error]);
    }

    const note = readNote(cellOf(record, NOTE_COLUMN));

    if (!note.ok) {
      return fail('noteTooLong');
    }

    if (dates.indexOf(date) !== index) {
      return fail('repeatedDate');
    }

    const row = { date, weightKg: weight.value, note: note.value };
    return valid({ row, outcome: outcomeOf(entriesByDate.get(date), row) });
  };

  const readings = records.flatMap((record, index) =>
    isBlank(record) ? [] : [readRecord(record, index)],
  );

  return {
    rows: readings.flatMap(importedRowOf),
    counts: {
      added: countOf(readings, 'added'),
      replaced: countOf(readings, 'replaced'),
      unchanged: countOf(readings, 'unchanged'),
    },
    errors: readings.flatMap((reading) => (reading.ok ? [] : [reading.error])),
  };
};
