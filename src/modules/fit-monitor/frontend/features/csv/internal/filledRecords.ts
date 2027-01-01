import { isBlankCell } from './cells.ts';
import type { NumberedRecord } from './parseCsvTable.ts';

export const filledRecords = (records: NumberedRecord[]): NumberedRecord[] =>
  records.filter(({ record }) => !record.every(isBlankCell));
