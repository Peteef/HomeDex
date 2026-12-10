import type {
  EntryFieldErrors,
  EntryFieldValues,
  NoteError,
  WeightError,
} from '../../components/entry-fields/EntryFields.tsx';
import { definedProps } from '#platform/shared';
import type { z } from 'zod';
import { entryInputSchema, parseWeight } from '../../../shared/entryInput.ts';

export type Reading<Value, Error> = { value: Value } | { error: Error };

type EntryInput = z.output<typeof entryInputSchema>;

type EntryFieldsReading = { input: EntryInput } | { errors: EntryFieldErrors };

const RANGE_ISSUES = new Set(['too_small', 'too_big']);

export const readWeight = (text: string): Reading<number, WeightError> => {
  const weightKg = parseWeight(text);

  if (weightKg === null) {
    return { error: 'weightInvalid' };
  }

  const checked = entryInputSchema.shape.weightKg.safeParse(weightKg);

  if (checked.success) {
    return { value: checked.data };
  }

  const outOfRange = checked.error.issues.some((issue) => RANGE_ISSUES.has(issue.code));
  return { error: outOfRange ? 'weightOutOfRange' : 'weightInvalid' };
};

export const readNote = (text: string): Reading<string | null, NoteError> => {
  const checked = entryInputSchema.shape.note.safeParse(text);
  return checked.success ? { value: checked.data } : { error: 'noteTooLong' };
};

const errorOf = <Error>(reading: Reading<unknown, Error>): Error | undefined =>
  'error' in reading ? reading.error : undefined;

export const readEntryFields = ({ weight, note }: EntryFieldValues): EntryFieldsReading => {
  const weightReading = readWeight(weight);
  const noteReading = readNote(note);

  if ('value' in weightReading && 'value' in noteReading) {
    return { input: { weightKg: weightReading.value, note: noteReading.value } };
  }

  return { errors: definedProps({ weight: errorOf(weightReading), note: errorOf(noteReading) }) };
};
