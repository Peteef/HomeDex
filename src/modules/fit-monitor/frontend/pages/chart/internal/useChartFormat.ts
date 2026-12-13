import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Period } from '../../../../shared/periods.ts';

const TIME_ZONE_OF_PARSED_CALENDAR_DATES = 'UTC';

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

const PERIOD_FORMAT: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: TIME_ZONE_OF_PARSED_CALENDAR_DATES,
};

const AXIS_WEIGHT_FORMAT: Intl.NumberFormatOptions = {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  useGrouping: false,
};

const PERIODS_WITH_MONTH_TICKS: Period[] = ['1Y', 'All'];

interface ChartFormat {
  tickFormatOf: (period: Period) => (time: number) => string;
  formatAxisWeight: (weightKg: number) => string;
  formatNames: (names: string[]) => string;
  formatPeriod: (from: string, to: string) => string;
}

const chartFormatOf = (language: string): ChartFormat => {
  const dayTickFormat = new Intl.DateTimeFormat(language, DAY_TICK_FORMAT);
  const monthTickFormat = new Intl.DateTimeFormat(language, MONTH_TICK_FORMAT);
  const periodFormat = new Intl.DateTimeFormat(language, PERIOD_FORMAT);
  const axisWeightFormat = new Intl.NumberFormat(language, AXIS_WEIGHT_FORMAT);
  const namesFormat = new Intl.ListFormat(language, { type: 'conjunction' });

  const formatDayTick = (time: number): string => dayTickFormat.format(time);

  const formatMonthTick = (time: number): string => monthTickFormat.format(time);

  const tickFormatOf = (period: Period) =>
    PERIODS_WITH_MONTH_TICKS.includes(period) ? formatMonthTick : formatDayTick;

  const formatAxisWeight = (weightKg: number): string => axisWeightFormat.format(weightKg);

  const formatNames = (names: string[]): string => namesFormat.format(names);

  const formatPeriod = (from: string, to: string): string =>
    periodFormat.formatRange(Date.parse(from), Date.parse(to));

  return {
    tickFormatOf,
    formatAxisWeight,
    formatNames,
    formatPeriod,
  };
};

export const useChartFormat = (): ChartFormat => {
  const { i18n } = useTranslation();
  return useMemo(() => chartFormatOf(i18n.language), [i18n.language]);
};
