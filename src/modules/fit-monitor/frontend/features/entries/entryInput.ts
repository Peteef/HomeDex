import type {
  EntryFieldErrors,
  EntryFieldValues,
  NoteError,
  WeightError,
} from '../../components/entry-fields/EntryFields.tsx';
import { definedProps } from '#platform/shared';
import type { z } from 'zod';
import { entryInputSchema, parseWeight } from '../../../shared/entryInput.ts';

export type Reading<Value, Error> = { ok: true; value: Value } | { ok: false; error: Error };

export const valid = <Value>(value: Value): Reading<Value, never> => ({
  ok: true,
  value,
});

export const invalid = <Error>(error: Error): Reading<never, Error> => ({
  ok: false,
  error,
});

type EntryInput = z.output<typeof entryInputSchema>;

const RANGE_ISSUES = new Set(['too_small', 'too_big']);

export const readWeight = (text: string): Reading<number, WeightError> => {
  const weightKg = parseWeight(text);

  if (weightKg === null) {
    return invalid('weightInvalid');
  }

  const checked = entryInputSchema.shape.weightKg.safeParse(weightKg);

  if (checked.success) {
    return valid(checked.data);
  }

  const outOfRange = checked.error.issues.some((issue) => RANGE_ISSUES.has(issue.code));
  return invalid(outOfRange ? 'weightOutOfRange' : 'weightInvalid');
};

export const readNote = (text: string): Reading<string | null, NoteError> => {
  const checked = entryInputSchema.shape.note.safeParse(text);
  return checked.success ? valid(checked.data) : invalid('noteTooLong');
};

const errorOf = <Error>(reading: Reading<unknown, Error>): Error | undefined =>
  reading.ok ? undefined : reading.error;

export const readEntryFields = ({
  weight,
  note,
}: EntryFieldValues): Reading<EntryInput, EntryFieldErrors> => {
  const weightReading = readWeight(weight);
  const noteReading = readNote(note);

  if (weightReading.ok && noteReading.ok) {
    return valid({ weightKg: weightReading.value, note: noteReading.value });
  }

  return invalid(definedProps({ weight: errorOf(weightReading), note: errorOf(noteReading) }));
};
