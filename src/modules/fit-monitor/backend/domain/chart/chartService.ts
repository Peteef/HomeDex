import type {
  ChartAnswer,
  ChartUser,
  DatedWeight,
  Entry,
  ShownUser,
  Stats,
} from '../../../shared/api.ts';
import { isPeriod, PERIODS } from '../../../shared/periods.ts';
import type { Period } from '../../../shared/periods.ts';
import type { AccountEntry, EntriesService } from '../entries/index.ts';
import type { UsersService } from '../users/index.ts';
import { invalidChart } from './errors.ts';
import { isWithin, periodRange } from './internal/period.ts';
import type { PeriodRange } from './internal/period.ts';
import { roundedKg, roundedToOneDecimal } from './internal/rounding.ts';
import { statsOf } from './internal/stats.ts';
import type { StatsInTenths } from './internal/stats.ts';
import { trendOf } from './internal/trend.ts';
import type { DatedTenths } from './types.ts';

export interface ChartService {
  chart(viewerId: number, period: string): ChartAnswer;
}

export interface ChartServiceOptions {
  today: () => string;
  users: Pick<UsersService, 'shown'>;
  entries: Pick<EntriesService, 'storedOf' | 'status'>;
}

const toDatedTenths = ({ entryOn, weightTenths }: AccountEntry): DatedTenths => ({
  date: Temporal.PlainDate.from(entryOn),
  tenths: weightTenths,
});

const toDatedWeight = ({ date, tenths }: DatedTenths): DatedWeight => ({
  date: date.toString(),
  weightKg: roundedKg(tenths),
});

const toStats = (stats: StatsInTenths): Stats => ({
  latest: toDatedWeight(stats.latest),
  first: toDatedWeight(stats.first),
  changeKg: roundedKg(stats.changeTenths),
  changePercent: roundedToOneDecimal(stats.changePercent),
  averagePerMonthKg:
    stats.averagePerMonthTenths === null ? null : roundedKg(stats.averagePerMonthTenths),
  lowest: toDatedWeight(stats.lowest),
  highest: toDatedWeight(stats.highest),
});

const withChanges = (stored: AccountEntry[]): Entry[] =>
  stored.map((entry, index) => {
    const previous = stored[index - 1];

    return {
      date: entry.entryOn,
      weightKg: roundedKg(entry.weightTenths),
      note: entry.note,
      changeKg:
        previous === undefined ? null : roundedKg(entry.weightTenths - previous.weightTenths),
    };
  });

const isInPeriod = (date: string, { from, to }: PeriodRange): boolean =>
  isWithin(Temporal.PlainDate.from(date), from, to);

const requirePeriod = (period: string): Period => {
  if (!isPeriod(period)) {
    throw invalidChart(`The period is not one of ${PERIODS.join(', ')}`);
  }

  return period;
};

export const chartService = ({ today, users, entries }: ChartServiceOptions): ChartService => {
  const chartUserOf = (user: ShownUser, stored: AccountEntry[], range: PeriodRange): ChartUser => {
    const weighIns = stored.map(toDatedTenths);
    const stats = statsOf(weighIns.filter(({ date }) => isWithin(date, range.from, range.to)));
    const { lastEntryOn, daysSinceLastEntry } = entries.status(user.id);

    return {
      ...user,
      partnerSlot: null,
      entries: withChanges(stored).filter(({ date }) => isInPeriod(date, range)),
      trend: trendOf(weighIns, range.from, range.to).map(toDatedWeight),
      stats: stats === null ? null : toStats(stats),
      lastEntryOn,
      daysSinceLastEntry,
    };
  };

  const chart = (viewerId: number, period: string): ChartAnswer => {
    const key = requirePeriod(period);
    const day = today();
    const shown = users.shown(viewerId);
    const stored = entries.storedOf(shown.map(({ id }) => id));
    const earliest = stored.at(0)?.entryOn;

    const range = periodRange(
      key,
      Temporal.PlainDate.from(day),
      earliest === undefined ? null : Temporal.PlainDate.from(earliest),
    );

    return {
      today: day,
      period: { key, from: range.from.toString(), to: range.to.toString() },
      users: shown.map((user) =>
        chartUserOf(
          user,
          stored.filter(({ accountId }) => accountId === user.id),
          range,
        ),
      ),
    };
  };

  return { chart };
};
