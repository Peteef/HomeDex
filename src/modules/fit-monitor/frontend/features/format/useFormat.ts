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

const TIME_ZONE_OF_PARSED_CALENDAR_DATES = 'UTC';

const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: TIME_ZONE_OF_PARSED_CALENDAR_DATES,
};

const NO_CHANGE = '—';
const MINUS_SIGN = '−';

const withMinusSign = ({ type, value }: Intl.NumberFormatPart): string =>
  type === 'minusSign' ? MINUS_SIGN : value;

interface Format {
  formatWeight: (weightKg: number) => string;
  formatWeightForInput: (weightKg: number) => string;
  formatChange: (changeKg: number | null) => string;
  formatDate: (date: string) => string;
}

const formatOf = (language: string): Format => {
  const numberFormat = new Intl.NumberFormat(language, NUMBER_FORMAT);
  const weightFormat = new Intl.NumberFormat(language, WEIGHT_FORMAT);
  const changeFormat = new Intl.NumberFormat(language, CHANGE_FORMAT);
  const dateFormat = new Intl.DateTimeFormat(language, DATE_FORMAT);

  const formatWeight = (weightKg: number): string => weightFormat.format(weightKg);

  const formatWeightForInput = (weightKg: number): string => numberFormat.format(weightKg);

  const formatChange = (changeKg: number | null): string => {
    if (changeKg === null) {
      return NO_CHANGE;
    }

    return changeFormat.formatToParts(changeKg).map(withMinusSign).join('');
  };

  const formatDate = (date: string): string => dateFormat.format(new Date(date));

  return {
    formatWeight,
    formatWeightForInput,
    formatChange,
    formatDate,
  };
};

// Mutable on purpose: a cache, so the many rows share one set of formatters per language.
const formatsByLanguage = new Map<string, Format>();

const cachedFormatOf = (language: string): Format => {
  const cached = formatsByLanguage.get(language);

  if (cached !== undefined) {
    return cached;
  }

  const built = formatOf(language);
  formatsByLanguage.set(language, built);
  return built;
};

export const useFormat = (): Format => {
  const { i18n } = useTranslation();
  return cachedFormatOf(i18n.language);
};
