import { Button, Dialog } from '#platform/frontend';
import type { SubmitEvent } from 'react';
import { EntryFields } from '../../../components/entry-fields/EntryFields.tsx';
import type {
  EntryField,
  EntryFieldErrors,
  EntryFieldValues,
} from '../../../components/entry-fields/EntryFields.tsx';
import { useFormat } from '../../../features/format/index.ts';
import { useText } from '../../../locales/index.ts';

export interface EditEntryErrors extends EntryFieldErrors {
  save?: 'saveFailed';
}

export interface MobileEditEntrySheetProps {
  date: string;
  values: EntryFieldValues;
  errors: EditEntryErrors;
  saving: boolean;
  onChange: (field: EntryField, value: string) => void;
  onSave: () => void;
  onDelete: () => void;
  onClose: () => void;
}

// The date cannot change: to move an entry, delete it and add it again.
export const MobileEditEntrySheet = ({
  date,
  values,
  errors,
  saving,
  onChange,
  onSave,
  onDelete,
  onClose,
}: MobileEditEntrySheetProps) => {
  const text = useText('entries.mobileEditEntrySheet');
  const actions = useText('common.actions');
  const errorTexts = useText('common.errors');
  const { formatDate } = useFormat();

  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSave();
  };

  return (
    <Dialog open title={text.title} onClose={onClose}>
      <form noValidate className="flex flex-col gap-4" onSubmit={submit}>
        <p className="text-dex-ink px-5 text-base font-bold">{formatDate(date)}</p>
        <EntryFields values={values} errors={errors} onChange={onChange} />
        {errors.save !== undefined && (
          <p role="alert" className="text-dex-red-text px-5 text-base font-bold">
            {errorTexts[errors.save]}
          </p>
        )}
        <Button type="submit" disabled={saving}>
          {saving ? actions.saving : actions.save}
        </Button>
        <Button variant="secondary" disabled={saving} onClick={onDelete}>
          {text.delete}
        </Button>
      </form>
    </Dialog>
  );
};
