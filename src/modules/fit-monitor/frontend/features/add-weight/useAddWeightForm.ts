import type {
  AddWeightErrors,
  AddWeightField,
  AddWeightFieldErrors,
  AddWeightValues,
  DateCheck,
  DateLimits,
} from '../../components/add-weight-dialog/AddWeightDialog.tsx';
import { applyIfNotNull, includeIf } from '#platform/shared';
import { useCallback, useState } from 'react';
import { useEntries, useSaveEntry, YOU } from '../entries/index.ts';
import { useStatus } from '../status/index.ts';
import { readAddWeight } from './internal/readAddWeight.ts';

interface FormState {
  edited: Partial<AddWeightValues>;
  submitted: boolean;
}

const NEW_FORM: FormState = { edited: {}, submitted: false };
const NO_FIELD_ERRORS: AddWeightFieldErrors = {};
const NO_LIMITS: DateLimits = {};
const SAVE_FAILED = { save: 'saveFailed' } as const;

const dateCheckOf = (ownEntries: { data?: unknown; isError: boolean }): DateCheck => {
  if (ownEntries.data !== undefined) {
    return 'done';
  }

  return ownEntries.isError ? 'failed' : 'pending';
};

const fieldErrorsAfterFirstSave = (
  form: FormState | null,
  reading: ReturnType<typeof readAddWeight> | null,
): AddWeightFieldErrors => {
  if (!form?.submitted || reading === null || reading.ok) {
    return NO_FIELD_ERRORS;
  }

  return reading.error;
};

export const useAddWeightForm = () => {
  const status = useStatus();
  const ownEntries = useEntries(YOU);
  const save = useSaveEntry();
  const { reset: forgetSaveFailure } = save;
  const [form, setForm] = useState<FormState | null>(null);
  const today = status.data?.today ?? ownEntries.data?.today ?? null;
  const dateCheck = dateCheckOf(ownEntries);
  const values: AddWeightValues = { date: today ?? '', weight: '', note: '', ...form?.edited };
  const readWithToday = (knownToday: string) => readAddWeight(values, knownToday);
  const reading = applyIfNotNull(today, readWithToday);

  const errors: AddWeightErrors = {
    ...fieldErrorsAfterFirstSave(form, reading),
    ...includeIf(save.isError, SAVE_FAILED),
  };

  const replaced = ownEntries.data?.entries.find(({ date }) => date === values.date);

  const open = useCallback((): void => {
    forgetSaveFailure();
    setForm(NEW_FORM);
  }, [forgetSaveFailure]);

  const closeForm = (): void => {
    setForm(null);
  };

  const closeUnlessSaving = (): void => {
    if (!save.isPending) {
      closeForm();
    }
  };

  const change = (field: AddWeightField, value: string): void => {
    setForm((current) => current && { ...current, edited: { ...current.edited, [field]: value } });
  };

  const retryDateCheck = (): void => {
    void ownEntries.refetch();
  };

  const submit = (): void => {
    if (form === null || save.isPending || dateCheck !== 'done') {
      return;
    }

    forgetSaveFailure();
    setForm({ ...form, submitted: true });

    if (reading?.ok === true) {
      save.mutate(reading.value, { onSuccess: closeForm });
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
    close: closeUnlessSaving,
    change,
    retryDateCheck,
    save: submit,
  };
};
