import Papa from 'papaparse';
import type { Entry, ImportRow } from '../../../shared/api.ts';
import { isEntryDate } from '../../../shared/entryInput.ts';
import { IMPORT_MAX_ROWS } from '../../../shared/limits.ts';
import { invalid, readNote, readWeight, valid } from '../entries/index.ts';
import type { Reading } from '../entries/index.ts';
import type {
  CsvErrorReason,
  CsvRefusal,
  CsvRowError,
  EntriesCsvReading,
  ImportCounts,
} from './types.ts';

interface ReadEntriesCsvOptions {
  today: string;
  ownEntries: Entry[];
}

type CsvRecord = string[];

interface NumberedRecord {
  record: CsvRecord;
  index: number;
}

interface Columns {
  date: number;
  weight: number;
  note: number;
}

type RowOutcome = keyof ImportCounts;

interface ReadRow {
  row: ImportRow;
  outcome: RowOutcome;
}

type RowReading = Reading<ReadRow, CsvRowError>;

const DATE_COLUMN = 'date';
const WEIGHT_COLUMN = 'weight';
const NOTE_COLUMN = 'note';
const NO_COLUMN = -1;
const HEADER_ROW = 1;
const HEADER_LINES = 1;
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

const cellAt = (record: CsvRecord, column: number): string => (record[column] ?? '').trim();

const isBlankCell = (cell: string): boolean => cell.trim() === '';

const isBlank = (record: CsvRecord): boolean => record.every(isBlankCell);

const hasExtraCells = (record: CsvRecord, columnCount: number): boolean =>
  !record.slice(columnCount).every(isBlankCell);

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

const readingOf = (readings: RowReading[]): EntriesCsvReading => ({
  rows: readings.flatMap(importedRowOf),
  counts: {
    added: countOf(readings, 'added'),
    replaced: countOf(readings, 'replaced'),
    unchanged: countOf(readings, 'unchanged'),
  },
  errors: readings.flatMap((reading) => (reading.ok ? [] : [reading.error])),
});

export const readEntriesCsv = (
  text: string,
  { today, ownEntries }: ReadEntriesCsvOptions,
): Reading<EntriesCsvReading, CsvRefusal> => {
  const { data, errors } = Papa.parse<CsvRecord>(text);
  const [header = [], ...records] = data;
  const headers = header.map(normalHeader);

  const columns: Columns = {
    date: headers.indexOf(DATE_COLUMN),
    weight: headers.indexOf(WEIGHT_COLUMN),
    note: headers.indexOf(NOTE_COLUMN),
  };

  if (columns.date === NO_COLUMN || columns.weight === NO_COLUMN) {
    return valid(MISSING_COLUMN);
  }

  const filled = records
    .map((record, index): NumberedRecord => ({
      record,
      index,
    }))
    .filter(({ record }) => !isBlank(record));

  if (filled.length > IMPORT_MAX_ROWS) {
    return invalid('tooManyRows');
  }

  const brokenIndexes = new Set(
    errors.flatMap(({ row }) => (row === undefined ? [] : [row - HEADER_LINES])),
  );

  const entriesByDate = new Map(ownEntries.map((entry) => [entry.date, entry]));

  const firstIndexByDate = new Map(
    records.map((record, index) => [cellAt(record, columns.date), index] as const).toReversed(),
  );

  const readRecord = ({ record, index }: NumberedRecord): RowReading => {
    const fail = (reason: CsvErrorReason): RowReading =>
      invalid({ row: rowNumberOf(index), reason });

    if (brokenIndexes.has(index) || hasExtraCells(record, header.length)) {
      return fail('badRow');
    }

    const date = cellAt(record, columns.date);

    if (!isEntryDate(date)) {
      return fail('badDate');
    }

    if (date > today) {
      return fail('futureDate');
    }

    const weight = readWeight(cellAt(record, columns.weight));

    if (!weight.ok) {
      return fail(WEIGHT_REASONS[weight.error]);
    }

    const note = readNote(cellAt(record, columns.note));

    if (!note.ok) {
      return fail('noteTooLong');
    }

    if (firstIndexByDate.get(date) !== index) {
      return fail('repeatedDate');
    }

    const row = { date, weightKg: weight.value, note: note.value };
    return valid({ row, outcome: outcomeOf(entriesByDate.get(date), row) });
  };

  return valid(readingOf(filled.map(readRecord)));
};
