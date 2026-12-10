import type {
  AddWeightErrors,
  AddWeightField,
  AddWeightValues,
  DateLimits,
} from '../../components/add-weight-dialog/AddWeightDialog.tsx';
import { includeIf } from '#platform/shared';
import { useState } from 'react';
import { useEntries, useSaveEntry } from '../entries/index.ts';
import { useStatus } from '../status/index.ts';
import { readAddWeight } from './internal/readAddWeight.ts';

interface FormState {
  // null follows today until the user picks a date, so a form opened before the status loads
  // still starts on today.
  date: string | null;
  weight: string;
  note: string;
  submitted: boolean;
}

const NEW_FORM: FormState = { date: null, weight: '', note: '', submitted: false };
const NO_ERRORS: AddWeightErrors = {};
const NO_LIMITS: DateLimits = {};
const SAVE_FAILED = { save: 'saveFailed' } as const;

// Field errors show after the first save attempt and then follow every change.
export const useAddWeightForm = () => {
  const status = useStatus();
  const ownEntries = useEntries(null);
  const save = useSaveEntry();
  const [form, setForm] = useState<FormState | null>(null);
  const today = status.data?.today ?? null;

  const values: AddWeightValues = {
    date: form?.date ?? today ?? '',
    weight: form?.weight ?? '',
    note: form?.note ?? '',
  };

  const reading = readAddWeight(values, today);
  const fieldErrors = form?.submitted === true && 'errors' in reading ? reading.errors : NO_ERRORS;
  const errors: AddWeightErrors = { ...fieldErrors, ...includeIf(save.isError, SAVE_FAILED) };
  const replaced = ownEntries.data?.entries.find(({ date }) => date === values.date);

  const open = (): void => {
    save.reset();
    setForm(NEW_FORM);
  };

  const close = (): void => {
    setForm(null);
  };

  const change = (field: AddWeightField, value: string): void => {
    setForm((current) => current && { ...current, [field]: value });
  };

  const submit = (): void => {
    if (form === null || save.isPending) {
      return;
    }

    setForm({ ...form, submitted: true });

    if ('entry' in reading) {
      save.mutate(reading.entry, { onSuccess: close });
    }
  };

  return {
    isOpen: form !== null,
    values,
    errors,
    dateLimits: today === null ? NO_LIMITS : { max: today },
    replacedWeightKg: replaced?.weightKg ?? null,
    saving: save.isPending,
    open,
    close,
    change,
    save: submit,
  };
};
