import type {
  AddWeightFieldErrors,
  AddWeightValues,
  DateError,
} from '../../../components/add-weight-dialog/AddWeightDialog.tsx';
import { definedProps } from '#platform/shared';
import { isEntryDate } from '../../../../shared/entryInput.ts';
import { readEntryFields } from '../../entries/index.ts';
import type { EntryValues } from '../../entries/index.ts';

export type AddWeightReading = { entry: EntryValues } | { errors: AddWeightFieldErrors };

// Without today, the server is left to refuse a date after it.
const dateErrorOf = (date: string, today: string | null): DateError | undefined => {
  if (!isEntryDate(date)) {
    return 'dateInvalid';
  }

  if (today !== null && date > today) {
    return 'dateInFuture';
  }

  return undefined;
};

export const readAddWeight = (values: AddWeightValues, today: string | null): AddWeightReading => {
  const dateError = dateErrorOf(values.date, today);
  const fields = readEntryFields(values);

  if (dateError === undefined && 'input' in fields) {
    return { entry: { date: values.date, ...fields.input } };
  }

  const fieldErrors = 'errors' in fields ? fields.errors : {};
  return { errors: { ...fieldErrors, ...definedProps({ date: dateError }) } };
};
