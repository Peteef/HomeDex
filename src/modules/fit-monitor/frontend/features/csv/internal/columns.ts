import type { CsvRecord } from './parseCsvTable.ts';

export interface Columns {
  date: number;
  weight: number;
  note: number;
}

const DATE_COLUMN = 'date';
const WEIGHT_COLUMN = 'weight';
const NOTE_COLUMN = 'note';
const NO_COLUMN = -1;

const normalHeader = (header: string): string => header.trim().toLowerCase();

export const findColumns = (header: CsvRecord): Columns | null => {
  const headers = header.map(normalHeader);

  const columns = {
    date: headers.indexOf(DATE_COLUMN),
    weight: headers.indexOf(WEIGHT_COLUMN),
    note: headers.indexOf(NOTE_COLUMN),
  };

  if (columns.date === NO_COLUMN || columns.weight === NO_COLUMN) {
    return null;
  }

  return columns;
};
