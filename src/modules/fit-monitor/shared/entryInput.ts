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

export const isEntryDate = (text: string): boolean => {
  const parts = ENTRY_DATE_PATTERN.exec(text);

  if (parts === null) {
    return false;
  }

  const year = Number(parts[1]);
  const monthIndex = Number(parts[2]) - 1;
  const day = Number(parts[3]);
  const date = new Date(Date.UTC(year, monthIndex, day));

  // Date.UTC reads the years 0 to 99 as 1900 to 1999, so the comparison below also rejects 0000 to
  // 0099.
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === monthIndex && date.getUTCDate() === day
  );
};

// For a weight read from text, the tenths are already an exact whole number. The tolerance absorbs
// the one or two ulp of error a weight carries from earlier arithmetic (0.1 * 3 * 100 is
// 30.000000000000004).
const hasAtMostOneDecimal = (weightKg: number): boolean => {
  const tenths = weightKg * 10;
  return Math.abs(tenths - Math.round(tenths)) <= Number.EPSILON * Math.abs(tenths);
};

const emptyToNull = (note: string | null): string | null => (note === '' ? null : note);

export const entryInputSchema = z.object({
  weightKg: z.number().min(WEIGHT_MIN_KG).max(WEIGHT_MAX_KG).refine(hasAtMostOneDecimal),
  note: z.string().trim().max(NOTE_MAX_LENGTH).nullable().transform(emptyToNull),
});
