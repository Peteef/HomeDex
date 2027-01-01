import type { ImportRow } from '../../../../shared/api.ts';
import { isEntryDate } from '../../../../shared/entryInput.ts';
import { invalid, readNote, readWeight, valid } from '../../entries/index.ts';
import type { Reading } from '../../entries/index.ts';
import type { CsvErrorReason, CsvRowError } from '../types.ts';
import { cellAt, isBlankCell } from './cells.ts';
import type { Columns } from './columns.ts';
import type { CsvRecord, CsvTable, NumberedRecord } from './parseCsvTable.ts';

export interface RowRules {
  columns: Columns;
  columnCount: number;
  today: string;
  brokenRows: ReadonlySet<number>;
  firstRowOfDate: ReadonlyMap<string, number>;
}

export type RowCheck = Reading<ImportRow, CsvRowError>;

const WEIGHT_REASONS = {
  weightInvalid: 'badWeight',
  weightOutOfRange: 'outOfRange',
} as const satisfies Record<string, CsvErrorReason>;

const failure = (row: number, reason: CsvErrorReason): RowCheck => invalid({ row, reason });

const hasExtraCells = (record: CsvRecord, columnCount: number): boolean =>
  !record.slice(columnCount).every(isBlankCell);

const isBroken = ({ record, row }: NumberedRecord, rules: RowRules): boolean =>
  rules.brokenRows.has(row) || hasExtraCells(record, rules.columnCount);

export const rowRules = (table: CsvTable, columns: Columns, today: string): RowRules => ({
  columns,
  columnCount: table.header.length,
  today,
  brokenRows: table.brokenRows,
  firstRowOfDate: new Map(
    table.records
      .map(({ record, row }) => [cellAt(record, columns.date), row] as const)
      .toReversed(),
  ),
});

export const checkRow = (numbered: NumberedRecord, rules: RowRules): RowCheck => {
  const { record, row } = numbered;

  if (isBroken(numbered, rules)) {
    return failure(row, 'badRow');
  }

  const date = cellAt(record, rules.columns.date);

  if (!isEntryDate(date)) {
    return failure(row, 'badDate');
  }

  if (date > rules.today) {
    return failure(row, 'futureDate');
  }

  const weight = readWeight(cellAt(record, rules.columns.weight));

  if (!weight.ok) {
    return failure(row, WEIGHT_REASONS[weight.error]);
  }

  const note = readNote(cellAt(record, rules.columns.note));

  if (!note.ok) {
    return failure(row, 'noteTooLong');
  }

  if (rules.firstRowOfDate.get(date) !== row) {
    return failure(row, 'repeatedDate');
  }

  return valid({ date, weightKg: weight.value, note: note.value });
};
