import type { CsvRecord } from './parseCsvTable.ts';

export const cellAt = (record: CsvRecord, column: number): string => (record[column] ?? '').trim();

export const isBlankCell = (cell: string): boolean => cell.trim() === '';
