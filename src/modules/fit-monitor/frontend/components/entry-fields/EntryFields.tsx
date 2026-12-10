import { TextInput } from '#platform/frontend';
import { definedProps, lookup } from '#platform/shared';
import { useText } from '../../locales/index.ts';

export type WeightError = 'weightInvalid' | 'weightOutOfRange';
export type NoteError = 'noteTooLong';

export interface EntryFieldValues {
  weight: string;
  note: string;
}

export type EntryField = keyof EntryFieldValues;

export interface EntryFieldErrors {
  weight?: WeightError;
  note?: NoteError;
}

export interface EntryFieldsProps {
  values: EntryFieldValues;
  errors: EntryFieldErrors;
  onChange: (field: EntryField, value: string) => void;
}

export const EntryFields = ({ values, errors, onChange }: EntryFieldsProps) => {
  const text = useText('components.entryFields');
  const errorTexts = useText('common.errors');

  return (
    <>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <TextInput
            label={text.weight}
            inputMode="decimal"
            autoComplete="off"
            value={values.weight}
            {...definedProps({ error: lookup(errorTexts, errors.weight) })}
            onChange={(event) => {
              onChange('weight', event.target.value);
            }}
          />
        </div>
        <span
          aria-hidden
          className="text-dex-ink mt-6 flex min-h-11 items-center text-base font-bold"
        >
          {text.kg}
        </span>
      </div>
      <TextInput
        label={text.note}
        autoComplete="off"
        value={values.note}
        {...definedProps({ error: lookup(errorTexts, errors.note) })}
        onChange={(event) => {
          onChange('note', event.target.value);
        }}
      />
    </>
  );
};
