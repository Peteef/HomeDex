import type { z } from 'zod';
import { entryInputSchema, isEntryDate } from '../../../../shared/entryInput.ts';
import { invalidEntry } from '../errors.ts';
import type { NewEntry } from './entryRepository.ts';
import { toTenths } from './weights.ts';

export type EntryInput = z.input<typeof entryInputSchema>;

const isAfter = (date: string, other: string): boolean =>
  Temporal.PlainDate.compare(date, other) > 0;

const requireEntryDate = (date: string, today: string): void => {
  if (!isEntryDate(date)) {
    throw invalidEntry('The date is not a calendar date as YYYY-MM-DD');
  }

  if (isAfter(date, today)) {
    throw invalidEntry('The date is after today');
  }
};

export const validEntry = (
  accountId: number,
  date: string,
  input: EntryInput,
  today: string,
): NewEntry => {
  requireEntryDate(date, today);
  const parsed = entryInputSchema.safeParse(input);

  if (!parsed.success) {
    throw invalidEntry('The weight or the note is not valid');
  }

  return {
    accountId,
    entryOn: date,
    weightTenths: toTenths(parsed.data.weightKg),
    note: parsed.data.note,
  };
};
