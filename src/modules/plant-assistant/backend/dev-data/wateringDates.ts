import { addDays, daysBetween, nextWateringAfter } from '../domain/schedule/index.ts';
import type { Intervals } from '../domain/schedule/index.ts';

// Real waterings are sometimes a day or two late; the pattern repeats.
const DAYS_LATE = [0, 1, 0, 2, 0, 0, 1];

const daysLateBefore = (count: number): number => DAYS_LATE[count % DAYS_LATE.length] ?? 0;

// The earlier watering after which the plant was due again on `wateredOn` (the interval that
// applies is the earlier day's, so it may change with the season), moved back by the days late
// unless that would cross into a season with a longer interval.
const previousWatering = (intervals: Intervals, wateredOn: string, daysLate: number): string => {
  const shortest = Math.min(intervals.summerIntervalDays, intervals.winterIntervalDays);
  const longest = Math.max(intervals.summerIntervalDays, intervals.winterIntervalDays);

  const wasDueBy = (gap: number): boolean =>
    daysBetween(nextWateringAfter(intervals, addDays(wateredOn, -gap)), wateredOn) >= 0;

  const onTime =
    Array.from({ length: longest - shortest + 1 }, (_, index) => shortest + index).find(wasDueBy) ??
    longest;

  const late = onTime + daysLate;
  return addDays(wateredOn, -(wasDueBy(late) ? late : onTime));
};

// `count` waterings ending on `lastWateredOn`, oldest first, after the day the plant was added
// (the first date). Each one falls on a day the plant was due, so the watering service accepts it.
export const wateringDates = (
  intervals: Intervals,
  lastWateredOn: string,
  count: number,
): string[] =>
  count === 0
    ? [lastWateredOn]
    : [
        ...wateringDates(
          intervals,
          previousWatering(intervals, lastWateredOn, daysLateBefore(count)),
          count - 1,
        ),
        lastWateredOn,
      ];
