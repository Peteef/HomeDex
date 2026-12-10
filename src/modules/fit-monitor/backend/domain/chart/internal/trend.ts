import type { DatedTenths } from '../types.ts';
import { isWithin } from './period.ts';

const TREND_WINDOW_DAYS = 14;

const meanOf = (values: number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

// A user has one entry per date, so the window holds at most TREND_WINDOW_DAYS entries and the
// search stops that far back: a daily weigher's All period stays linear, not quadratic.
const windowEndingAt = (
  entries: DatedTenths[],
  index: number,
  end: Temporal.PlainDate,
): DatedTenths[] => {
  const start = end.subtract({ days: TREND_WINDOW_DAYS - 1 });

  return entries
    .slice(Math.max(0, index - TREND_WINDOW_DAYS + 1), index + 1)
    .filter(({ date }) => isWithin(date, start, end));
};

// Takes one user's entries oldest first, the ones before `from` included.
export const trendOf = (
  entries: DatedTenths[],
  from: Temporal.PlainDate,
  to: Temporal.PlainDate,
): DatedTenths[] =>
  entries
    .map(({ date }, index) => ({
      date,
      tenths: meanOf(windowEndingAt(entries, index, date).map(({ tenths }) => tenths)),
    }))
    .filter(({ date }) => isWithin(date, from, to));
