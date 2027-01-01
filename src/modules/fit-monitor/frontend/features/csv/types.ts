import type { ImportAnswer, ImportRow } from '../../../shared/api.ts';

export type CsvErrorReason =
  | 'missingColumn'
  | 'badRow'
  | 'badDate'
  | 'futureDate'
  | 'badWeight'
  | 'outOfRange'
  | 'noteTooLong'
  | 'repeatedDate';

export interface CsvRowError {
  row: number;
  reason: CsvErrorReason;
}

export type ImportCounts = ImportAnswer;

export interface EntriesCsvReading {
  rows: ImportRow[];
  counts: ImportCounts;
  errors: CsvRowError[];
}

export type CsvRefusal = 'tooManyRows';
