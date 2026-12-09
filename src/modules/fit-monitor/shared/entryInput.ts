import { z } from 'zod';
import { NOTE_MAX_LENGTH, WEIGHT_MAX_KG, WEIGHT_MIN_KG } from './limits.ts';

const WEIGHT_PATTERN = /^\d+(?:[.,]\d+)?$/;
const ENTRY_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export const parseWeight = (text: string): number | null => {
  const trimmed = text.trim();

  if (!WEIGHT_PATTERN.test(trimmed)) {
    return null;
  }

  return Number(trimmed.replace(',', '.'));
};

// Date.UTC reads the years 0 to 99 as 1900 to 1999, so those dates fail the comparison too.
export const isEntryDate = (text: string): boolean => {
  const parts = ENTRY_DATE_PATTERN.exec(text);

  if (parts === null) {
    return false;
  }

  const year = Number(parts[1]);
  const monthIndex = Number(parts[2]) - 1;
  const day = Number(parts[3]);
  const date = new Date(Date.UTC(year, monthIndex, day));

  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === monthIndex && date.getUTCDate() === day
  );
};

// A weight in tenths is a whole number, give or take the rounding error of the multiplication.
const hasAtMostOneDecimal = (weightKg: number): boolean => {
  const tenths = weightKg * 10;
  return Math.abs(tenths - Math.round(tenths)) <= Number.EPSILON * Math.abs(tenths);
};

const emptyToNull = (note: string | null): string | null => (note === '' ? null : note);

export const entryInputSchema = z.object({
  weightKg: z.number().min(WEIGHT_MIN_KG).max(WEIGHT_MAX_KG).refine(hasAtMostOneDecimal),
  note: z.string().trim().max(NOTE_MAX_LENGTH).nullable().transform(emptyToNull),
});
