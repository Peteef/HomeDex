import { postForJson } from '#platform/frontend';
import type { ImportAnswer, ImportRow } from '../../../../shared/api.ts';

const IMPORT_PATH = '/m/fit-monitor/entries/import';

export const importEntries = (rows: ImportRow[]): Promise<ImportAnswer> =>
  postForJson<ImportAnswer>(IMPORT_PATH, { rows });
