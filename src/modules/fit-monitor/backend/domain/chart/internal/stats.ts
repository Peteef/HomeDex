import type { DatedTenths } from '../types.ts';

const DAYS_PER_MONTH = 30.44;
const MIN_DATES_FOR_AVERAGE = 2;
const PERCENT = 100;

export interface StatsInTenths {
  latest: DatedTenths;
  first: DatedTenths;
  changeTenths: number;
  changePercent: number;
  averagePerMonthTenths: number | null;
  lowest: DatedTenths;
  highest: DatedTenths;
}

const sumOf = (values: number[]): number => values.reduce((sum, value) => sum + value, 0);

const lowerOf = (lowest: DatedTenths, entry: DatedTenths): DatedTenths =>
  entry.tenths < lowest.tenths ? entry : lowest;

const higherOf = (highest: DatedTenths, entry: DatedTenths): DatedTenths =>
  entry.tenths > highest.tenths ? entry : highest;

const slopePerDay = (entries: DatedTenths[], first: Temporal.PlainDate): number => {
  const points = entries.map(({ date, tenths }) => ({
    x: first.until(date, { largestUnit: 'day' }).days,
    y: tenths,
  }));

  const meanX = sumOf(points.map(({ x }) => x)) / points.length;
  const meanY = sumOf(points.map(({ y }) => y)) / points.length;
  const covariance = sumOf(points.map(({ x, y }) => (x - meanX) * (y - meanY)));
  const variance = sumOf(points.map(({ x }) => (x - meanX) ** 2));

  return covariance / variance;
};

// Takes one user's entries in the period, oldest first: the first and the latest are the ends of
// the list, and on a tie the reduce keeps the earlier entry, so the lowest and the highest are the
// earliest of equal weights. The average needs two dates, else the slope divides by zero.
export const statsOf = (entries: DatedTenths[]): StatsInTenths | null => {
  const first = entries.at(0);
  const latest = entries.at(-1);

  if (first === undefined || latest === undefined) {
    return null;
  }

  const changeTenths = latest.tenths - first.tenths;
  const dateCount = new Set(entries.map(({ date }) => date.toString())).size;
  const hasAverage = dateCount >= MIN_DATES_FOR_AVERAGE;

  return {
    latest,
    first,
    changeTenths,
    changePercent: (changeTenths * PERCENT) / first.tenths,
    averagePerMonthTenths: hasAverage ? slopePerDay(entries, first.date) * DAYS_PER_MONTH : null,
    lowest: entries.reduce(lowerOf, first),
    highest: entries.reduce(higherOf, first),
  };
};
