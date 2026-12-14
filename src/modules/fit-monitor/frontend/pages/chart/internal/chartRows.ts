import type { ChartUser, Entry, ShownUser } from '../../../../shared/api.ts';
import { hasLineInPeriod } from './chartUsers.ts';

export interface ChartRow {
  date: string;
  time: number;
  entries: Record<number, Entry>;
  trends: Record<number, number>;
}

export interface WeighIn {
  user: ShownUser;
  entry: Entry;
}

interface UserPoints<Point> {
  userId: number;
  byDate: Map<string, Point>;
}

const pointsOn = <Point>(date: string, users: UserPoints<Point>[]): Record<number, Point> =>
  Object.fromEntries(
    users.flatMap(({ userId, byDate }) => {
      const point = byDate.get(date);
      return point === undefined ? [] : [[userId, point]];
    }),
  );

const entriesByDate = ({ id, entries }: ChartUser): UserPoints<Entry> => ({
  userId: id,
  byDate: new Map(entries.map((entry) => [entry.date, entry])),
});

const trendByDate = ({ id, trend }: ChartUser): UserPoints<number> => ({
  userId: id,
  byDate: new Map(trend.map(({ date, weightKg }) => [date, weightKg])),
});

export const chartRows = (users: ChartUser[], withTrend: boolean): ChartRow[] => {
  const entries = users.map(entriesByDate);
  const trends = withTrend ? users.filter(hasLineInPeriod).map(trendByDate) : [];
  const dates = new Set([...entries, ...trends].flatMap(({ byDate }) => [...byDate.keys()]));

  return [...dates].toSorted().map((date) => ({
    date,
    time: Date.parse(date),
    entries: pointsOn(date, entries),
    trends: pointsOn(date, trends),
  }));
};

export const weightsDrawnIn = (rows: ChartRow[]): number[] =>
  rows.flatMap(({ entries, trends }) => [
    ...Object.values(entries).map(({ weightKg }) => weightKg),
    ...Object.values(trends),
  ]);

export const weighInsOn = (row: ChartRow, users: ShownUser[]): WeighIn[] =>
  users.flatMap((user) => {
    const entry = row.entries[user.id];
    return entry === undefined ? [] : [{ user, entry }];
  });
