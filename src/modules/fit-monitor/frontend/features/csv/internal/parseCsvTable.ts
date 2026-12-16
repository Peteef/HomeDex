import Papa from 'papaparse';

export type CsvRecord = string[];

export interface NumberedRecord {
  record: CsvRecord;
  row: number;
}

export interface CsvTable {
  header: CsvRecord;
  records: NumberedRecord[];
  brokenRows: ReadonlySet<number>;
}

const HEADER_LINES = 1;
const FIRST_SPREADSHEET_ROW = 1;

const rowOfLine = (line: number): number => line + FIRST_SPREADSHEET_ROW;

export const parseCsvTable = (text: string): CsvTable => {
  const { data, errors } = Papa.parse<CsvRecord>(text);
  const [header = [], ...records] = data;

  return {
    header,
    records: records.map((record, index) => ({
      record,
      row: rowOfLine(index + HEADER_LINES),
    })),
    brokenRows: new Set(errors.flatMap(({ row }) => (row === undefined ? [] : [rowOfLine(row)]))),
  };
};
