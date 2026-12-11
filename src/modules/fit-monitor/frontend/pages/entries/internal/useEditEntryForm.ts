import { includeIf } from '#platform/shared';
import { useState } from 'react';
import type {
  EntryField,
  EntryFieldErrors,
} from '../../../components/entry-fields/EntryFields.tsx';
import { readEntryFields, useSaveEntry } from '../../../features/entries/index.ts';
import { useFormat } from '../../../features/format/index.ts';
import type { Entry } from '../../../../shared/api.ts';
import type { EditEntryErrors } from '../components/MobileEditEntrySheet.tsx';

export interface EditEntryForm {
  entry: Entry;
  weight: string;
  note: string;
  submitted: boolean;
}

const NO_ERRORS: EntryFieldErrors = {};
const SAVE_FAILED = { save: 'saveFailed' } as const;

const fieldErrorsAfterFirstSave = (form: EditEntryForm | null): EntryFieldErrors => {
  if (!form?.submitted) {
    return NO_ERRORS;
  }

  const reading = readEntryFields(form);
  return reading.ok ? NO_ERRORS : reading.error;
};

export const useEditEntryForm = () => {
  const save = useSaveEntry();
  const { reset: forgetSaveFailure } = save;
  const { formatWeightForInput } = useFormat();
  const [form, setForm] = useState<EditEntryForm | null>(null);

  const errors: EditEntryErrors = {
    ...fieldErrorsAfterFirstSave(form),
    ...includeIf(save.isError, SAVE_FAILED),
  };

  const open = (entry: Entry): void => {
    forgetSaveFailure();

    setForm({
      entry,
      weight: formatWeightForInput(entry.weightKg),
      note: entry.note ?? '',
      submitted: false,
    });
  };

  const closeForm = (): void => {
    setForm(null);
  };

  const closeUnlessSaving = (): void => {
    if (!save.isPending) {
      closeForm();
    }
  };

  const change = (field: EntryField, value: string): void => {
    setForm((current) => current && { ...current, [field]: value });
  };

  const submit = (): void => {
    if (form === null || save.isPending) {
      return;
    }

    forgetSaveFailure();
    setForm({ ...form, submitted: true });
    const reading = readEntryFields(form);

    if (reading.ok) {
      save.mutate({ date: form.entry.date, ...reading.value }, { onSuccess: closeForm });
    }
  };

  return {
    form,
    errors,
    saving: save.isPending,
    open,
    close: closeUnlessSaving,
    change,
    save: submit,
  };
};
