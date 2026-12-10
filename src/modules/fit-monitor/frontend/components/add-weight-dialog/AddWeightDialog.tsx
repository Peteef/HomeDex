import { Button, Dialog, TextInput } from '#platform/frontend';
import { definedProps, lookup } from '#platform/shared';
import type { SubmitEvent } from 'react';
import { useText } from '../../locales/index.ts';
import { EntryFields } from '../entry-fields/EntryFields.tsx';
import type { EntryFieldErrors, EntryFieldValues } from '../entry-fields/EntryFields.tsx';

export type DateError = 'dateInvalid' | 'dateInFuture';

export interface AddWeightValues extends EntryFieldValues {
  date: string;
}

export type AddWeightField = keyof AddWeightValues;

export interface AddWeightFieldErrors extends EntryFieldErrors {
  date?: DateError;
}

export interface AddWeightErrors extends AddWeightFieldErrors {
  save?: 'saveFailed';
}

export interface DateLimits {
  max?: string;
}

export interface AddWeightDialogProps {
  open: boolean;
  values: AddWeightValues;
  errors: AddWeightErrors;
  dateLimits: DateLimits;
  replacedWeight: string | null;
  saving: boolean;
  onChange: (field: AddWeightField, value: string) => void;
  onSave: () => void;
  onClose: () => void;
}

export const AddWeightDialog = ({
  open,
  values,
  errors,
  dateLimits,
  replacedWeight,
  saving,
  onChange,
  onSave,
  onClose,
}: AddWeightDialogProps) => {
  const text = useText('components.addWeightDialog');
  const actions = useText('common.actions');
  const errorTexts = useText('common.errors');

  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSave();
  };

  return (
    <Dialog open={open} title={text.title} onClose={onClose}>
      <form noValidate className="flex flex-col gap-4" onSubmit={submit}>
        <TextInput
          label={text.date}
          type="date"
          value={values.date}
          {...dateLimits}
          {...definedProps({ error: lookup(text.errors, errors.date) })}
          onChange={(event) => {
            onChange('date', event.target.value);
          }}
        />
        {replacedWeight !== null && (
          <p
            role="status"
            className="bg-dex-amber-soft text-dex-amber-text rounded-2xl px-5 py-3 text-base font-bold"
          >
            {text.replaces({ weight: replacedWeight })}
          </p>
        )}
        <EntryFields values={values} errors={errors} onChange={onChange} />
        {errors.save !== undefined && (
          <p role="alert" className="text-dex-red-text px-5 text-base font-bold">
            {errorTexts[errors.save]}
          </p>
        )}
        <Button type="submit" disabled={saving}>
          {saving ? actions.saving : actions.save}
        </Button>
      </form>
    </Dialog>
  );
};
