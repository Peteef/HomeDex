import type { Entry } from '../../../../shared/api.ts';
import type { StoredEntry } from './entryRepository.ts';

export const TENTHS_PER_KG = 10;

export type WeighedEntry = Pick<StoredEntry, 'entryOn' | 'weightTenths' | 'note'>;

export const toTenths = (weightKg: number): number => Math.round(weightKg * TENTHS_PER_KG);

export const toKg = (tenths: number): number => tenths / TENTHS_PER_KG;

const withChangeFromPrevious = (
  entry: WeighedEntry,
  index: number,
  entries: WeighedEntry[],
): Entry => {
  const previous = entries[index - 1];

  return {
    date: entry.entryOn,
    weightKg: toKg(entry.weightTenths),
    note: entry.note,
    changeKg: previous === undefined ? null : toKg(entry.weightTenths - previous.weightTenths),
  };
};

// Takes one user's entries oldest first.
export const withChanges = (entries: WeighedEntry[]): Entry[] =>
  entries.map(withChangeFromPrevious);
