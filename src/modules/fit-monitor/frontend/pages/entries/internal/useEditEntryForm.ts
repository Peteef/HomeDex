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

const fieldErrorsOf = (form: EditEntryForm | null): EntryFieldErrors => {
  if (!form?.submitted) {
    return NO_ERRORS;
  }

  const reading = readEntryFields(form);
  return 'errors' in reading ? reading.errors : NO_ERRORS;
};

// Field errors show after the first save attempt and then follow every change.
export const useEditEntryForm = () => {
  const save = useSaveEntry();
  const { formatWeightNumber } = useFormat();
  const [form, setForm] = useState<EditEntryForm | null>(null);

  const errors: EditEntryErrors = {
    ...fieldErrorsOf(form),
    ...includeIf(save.isError, SAVE_FAILED),
  };

  const open = (entry: Entry): void => {
    save.reset();

    setForm({
      entry,
      weight: formatWeightNumber(entry.weightKg),
      note: entry.note ?? '',
      submitted: false,
    });
  };

  const closeForm = (): void => {
    setForm(null);
  };

  // A close during a save would hide its failure, so the sheet stays until the save ends.
  const close = (): void => {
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

    save.reset();
    setForm({ ...form, submitted: true });
    const reading = readEntryFields(form);

    if ('input' in reading) {
      save.mutate({ date: form.entry.date, ...reading.input }, { onSuccess: closeForm });
    }
  };

  return {
    form,
    errors,
    saving: save.isPending,
    open,
    close,
    change,
    save: submit,
  };
};
