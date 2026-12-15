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

const WHOLE_NUMBER_FORMAT: Intl.NumberFormatOptions = {
  maximumFractionDigits: 0,
  useGrouping: false,
};

const CHANGE_FORMAT: Intl.NumberFormatOptions = { ...WEIGHT_FORMAT, signDisplay: 'exceptZero' };

const CHANGE_PERCENT_FORMAT: Intl.NumberFormatOptions = {
  ...NUMBER_FORMAT,
  style: 'percent',
  signDisplay: 'exceptZero',
};

const PERCENT = 100;

const DAYS_AGO_FORMAT: Intl.RelativeTimeFormatOptions = { numeric: 'auto' };

const TIME_ZONE_OF_PARSED_CALENDAR_DATES = 'UTC';

const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: TIME_ZONE_OF_PARSED_CALENDAR_DATES,
};

const DAY_TICK_FORMAT: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'short',
  timeZone: TIME_ZONE_OF_PARSED_CALENDAR_DATES,
};

const MONTH_TICK_FORMAT: Intl.DateTimeFormatOptions = {
  month: 'short',
  year: 'numeric',
  timeZone: TIME_ZONE_OF_PARSED_CALENDAR_DATES,
};

const SHORT_DATE_FORMAT: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: TIME_ZONE_OF_PARSED_CALENDAR_DATES,
};

const NAMES_FORMAT: Intl.ListFormatOptions = { type: 'conjunction' };

const NO_CHANGE = '—';
const MINUS_SIGN = '−';

const withMinusSign = ({ type, value }: Intl.NumberFormatPart): string =>
  type === 'minusSign' ? MINUS_SIGN : value;

interface Format {
  formatWeight: (weightKg: number) => string;
  formatWeightNumber: (weightKg: number) => string;
  formatWholeWeightNumber: (weightKg: number) => string;
  formatChange: (changeKg: number | null) => string;
  formatChangePercent: (changePercent: number) => string;
  formatDate: (date: string) => string;
  formatShortDate: (date: string) => string;
  formatDaysAgo: (days: number) => string;
  formatDayTick: (time: number) => string;
  formatMonthTick: (time: number) => string;
  formatPeriod: (from: string, to: string) => string;
  formatNames: (names: string[]) => string;
}

const formatOf = (language: string): Format => {
  const numberFormat = new Intl.NumberFormat(language, NUMBER_FORMAT);
  const wholeNumberFormat = new Intl.NumberFormat(language, WHOLE_NUMBER_FORMAT);
  const weightFormat = new Intl.NumberFormat(language, WEIGHT_FORMAT);
  const changeFormat = new Intl.NumberFormat(language, CHANGE_FORMAT);
  const changePercentFormat = new Intl.NumberFormat(language, CHANGE_PERCENT_FORMAT);
  const dateFormat = new Intl.DateTimeFormat(language, DATE_FORMAT);
  const shortDateFormat = new Intl.DateTimeFormat(language, SHORT_DATE_FORMAT);
  const daysAgoFormat = new Intl.RelativeTimeFormat(language, DAYS_AGO_FORMAT);
  const dayTickFormat = new Intl.DateTimeFormat(language, DAY_TICK_FORMAT);
  const monthTickFormat = new Intl.DateTimeFormat(language, MONTH_TICK_FORMAT);
  const namesFormat = new Intl.ListFormat(language, NAMES_FORMAT);

  const formatWeight = (weightKg: number): string => weightFormat.format(weightKg);

  const formatWeightNumber = (weightKg: number): string => numberFormat.format(weightKg);

  const formatWholeWeightNumber = (weightKg: number): string => wholeNumberFormat.format(weightKg);

  const formatChange = (changeKg: number | null): string => {
    if (changeKg === null) {
      return NO_CHANGE;
    }

    return changeFormat.formatToParts(changeKg).map(withMinusSign).join('');
  };

  const formatChangePercent = (changePercent: number): string =>
    changePercentFormat
      .formatToParts(changePercent / PERCENT)
      .map(withMinusSign)
      .join('');

  const formatDate = (date: string): string => dateFormat.format(new Date(date));

  const formatShortDate = (date: string): string => shortDateFormat.format(new Date(date));

  const formatDaysAgo = (days: number): string => daysAgoFormat.format(-days, 'day');

  const formatDayTick = (time: number): string => dayTickFormat.format(time);

  const formatMonthTick = (time: number): string => monthTickFormat.format(time);

  const formatPeriod = (from: string, to: string): string =>
    shortDateFormat.formatRange(Date.parse(from), Date.parse(to));

  const formatNames = (names: string[]): string => namesFormat.format(names);

  return {
    formatWeight,
    formatWeightNumber,
    formatWholeWeightNumber,
    formatChange,
    formatChangePercent,
    formatDate,
    formatShortDate,
    formatDaysAgo,
    formatDayTick,
    formatMonthTick,
    formatPeriod,
    formatNames,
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
