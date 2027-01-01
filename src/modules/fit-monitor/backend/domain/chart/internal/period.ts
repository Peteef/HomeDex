import type { Period } from '../../../../shared/periods.ts';

const MONTHS_BACK = {
  '1M': 1,
  '3M': 3,
  '6M': 6,
  '1Y': 12,
} as const satisfies Record<Exclude<Period, 'All'>, number>;

export interface PeriodRange {
  from: Temporal.PlainDate;
  to: Temporal.PlainDate;
}

const isBefore = (date: Temporal.PlainDate, other: Temporal.PlainDate): boolean =>
  Temporal.PlainDate.compare(date, other) < 0;

const earlierOf = (date: Temporal.PlainDate, other: Temporal.PlainDate): Temporal.PlainDate =>
  isBefore(other, date) ? other : date;

export const periodRange = (
  period: Period,
  today: Temporal.PlainDate,
  earliest: Temporal.PlainDate | null,
): PeriodRange => {
  if (period === 'All') {
    // When today moves back, every entry can be after it: start at today, so `from` is never after
    // `to`.
    return {
      from: earlierOf(earliest ?? today, today),
      to: today,
    };
  }

  return {
    from: today.subtract({ months: MONTHS_BACK[period] }),
    to: today,
  };
};

export const isWithin = (
  date: Temporal.PlainDate,
  from: Temporal.PlainDate,
  to: Temporal.PlainDate,
): boolean => !isBefore(date, from) && !isBefore(to, date);
