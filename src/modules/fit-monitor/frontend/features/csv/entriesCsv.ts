import Papa from 'papaparse';
import type { Entry } from '../../../shared/api.ts';

const HEADER = ['date', 'weight', 'note'];
const WEIGHT_DECIMALS = 1;

const toCells = ({ date, weightKg, note }: Entry): string[] => [
  date,
  weightKg.toFixed(WEIGHT_DECIMALS),
  note ?? '',
];

export const entriesCsv = (newestFirst: Entry[]): string =>
  Papa.unparse({ fields: HEADER, data: newestFirst.toReversed().map(toCells) });
