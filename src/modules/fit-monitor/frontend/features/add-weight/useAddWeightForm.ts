import type {
  AddWeightErrors,
  AddWeightField,
  AddWeightValues,
  DateCheck,
  DateLimits,
} from '../../components/add-weight-dialog/AddWeightDialog.tsx';
import { includeIf } from '#platform/shared';
import { useCallback, useState } from 'react';
import { useEntries, useSaveEntry } from '../entries/index.ts';
import { useStatus } from '../status/index.ts';
import { readAddWeight } from './internal/readAddWeight.ts';

interface FormState {
  // null follows today until the user picks a date, so a form opened before today is known
  // still starts on it.
  date: string | null;
  weight: string;
  note: string;
  submitted: boolean;
}

const NEW_FORM: FormState = { date: null, weight: '', note: '', submitted: false };
const NO_ERRORS: AddWeightErrors = {};
const NO_LIMITS: DateLimits = {};
const SAVE_FAILED = { save: 'saveFailed' } as const;

// The replace warning needs your entries, so a date counts as checked only once they have loaded;
// an unknown list never passes for "no entry on that date". Their answer also carries today.
const dateCheckOf = (entries: { data?: unknown; isError: boolean }): DateCheck => {
  if (entries.data !== undefined) {
    return 'done';
  }

  return entries.isError ? 'failed' : 'pending';
};

// Field errors show after the first save attempt and then follow every change.
export const useAddWeightForm = () => {
  const status = useStatus();
  const ownEntries = useEntries(null);
  const save = useSaveEntry();
  const { reset } = save;
  const [form, setForm] = useState<FormState | null>(null);
  const today = status.data?.today ?? ownEntries.data?.today ?? null;
  const dateCheck = dateCheckOf(ownEntries);

  const values: AddWeightValues = {
    date: form?.date ?? today ?? '',
    weight: form?.weight ?? '',
    note: form?.note ?? '',
  };

  const reading = readAddWeight(values, today);
  const fieldErrors = form?.submitted === true && 'errors' in reading ? reading.errors : NO_ERRORS;
  const errors: AddWeightErrors = { ...fieldErrors, ...includeIf(save.isError, SAVE_FAILED) };
  const replaced = ownEntries.data?.entries.find(({ date }) => date === values.date);

  // Stable, so the pages under the layout keep their outlet context between renders.
  const open = useCallback((): void => {
    reset();
    setForm(NEW_FORM);
  }, [reset]);

  const closeForm = (): void => {
    setForm(null);
  };

  // A close during a save would hide its failure, so the dialog stays until the save ends.
  const close = (): void => {
    if (!save.isPending) {
      closeForm();
    }
  };

  const change = (field: AddWeightField, value: string): void => {
    setForm((current) => current && { ...current, [field]: value });
  };

  const retryDateCheck = (): void => {
    void ownEntries.refetch();
  };

  const submit = (): void => {
    if (form === null || save.isPending || dateCheck !== 'done') {
      return;
    }

    reset();
    setForm({ ...form, submitted: true });

    if ('entry' in reading) {
      save.mutate(reading.entry, { onSuccess: closeForm });
    }
  };

  return {
    isOpen: form !== null,
    values,
    errors,
    dateCheck,
    dateLimits: today === null ? NO_LIMITS : { max: today },
    replacedWeightKg: replaced?.weightKg ?? null,
    saving: save.isPending,
    open,
    close,
    change,
    retryDateCheck,
    save: submit,
  };
};
