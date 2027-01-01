import type { Entry } from '../../../shared/api.ts';
import { IMPORT_MAX_ROWS } from '../../../shared/limits.ts';
import { invalid, valid } from '../entries/index.ts';
import type { Reading } from '../entries/index.ts';
import { checkRow, rowRules } from './internal/checkRow.ts';
import { findColumns } from './internal/columns.ts';
import { filledRecords } from './internal/filledRecords.ts';
import { parseCsvTable } from './internal/parseCsvTable.ts';
import { summarise } from './internal/summarise.ts';
import type { CsvRefusal, EntriesCsvReading } from './types.ts';

interface ReadEntriesCsvOptions {
  today: string;
  ownEntries: Entry[];
}

const HEADER_ROW = 1;

const MISSING_COLUMN: EntriesCsvReading = {
  rows: [],
  counts: { added: 0, replaced: 0, unchanged: 0 },
  errors: [{ row: HEADER_ROW, reason: 'missingColumn' }],
};

export const readEntriesCsv = (
  text: string,
  { today, ownEntries }: ReadEntriesCsvOptions,
): Reading<EntriesCsvReading, CsvRefusal> => {
  const table = parseCsvTable(text);
  const columns = findColumns(table.header);

  if (columns === null) {
    return valid(MISSING_COLUMN);
  }

  const filled = filledRecords(table.records);

  if (filled.length > IMPORT_MAX_ROWS) {
    return invalid('tooManyRows');
  }

  const rules = rowRules(table, columns, today);
  const checks = filled.map((record) => checkRow(record, rules));
  return valid(summarise(checks, ownEntries));
};
