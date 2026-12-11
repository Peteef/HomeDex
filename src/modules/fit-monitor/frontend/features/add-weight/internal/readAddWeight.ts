import type {
  AddWeightFieldErrors,
  AddWeightValues,
  DateError,
} from '../../../components/add-weight-dialog/AddWeightDialog.tsx';
import { definedProps } from '#platform/shared';
import { isEntryDate } from '../../../../shared/entryInput.ts';
import { invalid, readEntryFields, valid } from '../../entries/index.ts';
import type { EntryValues, Reading } from '../../entries/index.ts';

const NO_FIELD_ERRORS: AddWeightFieldErrors = {};

const dateErrorOf = (date: string, today: string): DateError | undefined => {
  if (!isEntryDate(date)) {
    return 'dateInvalid';
  }

  if (date > today) {
    return 'dateInFuture';
  }

  return undefined;
};

export const readAddWeight = (
  values: AddWeightValues,
  today: string,
): Reading<EntryValues, AddWeightFieldErrors> => {
  const dateError = dateErrorOf(values.date, today);
  const fields = readEntryFields(values);

  if (dateError === undefined && fields.ok) {
    return valid({ date: values.date, ...fields.value });
  }

  const fieldErrors = fields.ok ? NO_FIELD_ERRORS : fields.error;
  return invalid({ ...fieldErrors, ...definedProps({ date: dateError }) });
};
