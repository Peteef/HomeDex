import type { ChartAnswer } from '../../../../shared/api.ts';
import type { Period } from '../../../../shared/periods.ts';

export interface TimeTicks {
  unit: 'day' | 'month';
  times: number[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS_PER_YEAR = 12;
const PERIODS_IN_MONTHS: Period[] = ['1Y', 'All'];
const MIN_MONTH_STARTS = 5;

const everyDayBetween = (from: number, to: number): number[] =>
  Array.from({ length: (to - from) / DAY_MS + 1 }, (_, index) => from + index * DAY_MS);

const monthNumber = (date: Date): number =>
  date.getUTCFullYear() * MONTHS_PER_YEAR + date.getUTCMonth();

const everyMonthStartBetween = (from: number, to: number): number[] => {
  const first = new Date(from);
  const monthsTouched = monthNumber(new Date(to)) - monthNumber(first) + 1;

  return Array.from({ length: monthsTouched }, (_, index) =>
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + index),
  ).filter((monthStart) => monthStart >= from);
};

export const timeTicks = ({ key, from, to }: ChartAnswer['period']): TimeTicks => {
  const start = Date.parse(from);
  const end = Date.parse(to);
  const monthStarts = everyMonthStartBetween(start, end);

  const isLongEnoughForMonths =
    PERIODS_IN_MONTHS.includes(key) && monthStarts.length >= MIN_MONTH_STARTS;

  if (isLongEnoughForMonths) {
    return {
      unit: 'month',
      times: monthStarts,
    };
  }

  return {
    unit: 'day',
    times: everyDayBetween(start, end),
  };
};
