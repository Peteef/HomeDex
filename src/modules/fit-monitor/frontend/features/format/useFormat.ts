import { useTranslation } from 'react-i18next';

const NUMBER_FORMAT: Intl.NumberFormatOptions = {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  useGrouping: false,
};

const WEIGHT_FORMAT: Intl.NumberFormatOptions = {
  ...NUMBER_FORMAT,
  style: 'unit',
  unit: 'kilogram',
};

const CHANGE_FORMAT: Intl.NumberFormatOptions = { ...WEIGHT_FORMAT, signDisplay: 'exceptZero' };

// A calendar date parses as midnight UTC, so it is formatted in UTC to stay on the same day.
const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
};

const NO_CHANGE = '—';
const MINUS_SIGN = '−';

export const useFormat = () => {
  const { i18n } = useTranslation();
  const numberFormat = new Intl.NumberFormat(i18n.language, NUMBER_FORMAT);
  const weightFormat = new Intl.NumberFormat(i18n.language, WEIGHT_FORMAT);
  const changeFormat = new Intl.NumberFormat(i18n.language, CHANGE_FORMAT);
  const dateFormat = new Intl.DateTimeFormat(i18n.language, DATE_FORMAT);

  const formatWeight = (weightKg: number): string => weightFormat.format(weightKg);

  // For a weight field: the number alone, which parseWeight reads back in either language.
  const formatWeightNumber = (weightKg: number): string => numberFormat.format(weightKg);

  // Intl writes a hyphen-minus in English and Polish; a change shows the real minus sign.
  const formatChange = (changeKg: number | null): string => {
    if (changeKg === null) {
      return NO_CHANGE;
    }

    return changeFormat
      .formatToParts(changeKg)
      .map(({ type, value }) => (type === 'minusSign' ? MINUS_SIGN : value))
      .join('');
  };

  const formatDate = (date: string): string => dateFormat.format(new Date(date));

  return {
    formatWeight,
    formatWeightNumber,
    formatChange,
    formatDate,
  };
};
