import type { ReactNode } from 'react';
import type { ChartUser, DatedWeight, Stats } from '../../../../shared/api.ts';
import type { Period } from '../../../../shared/periods.ts';
import { WeightChange } from '../../../components/weight-change/WeightChange.tsx';
import { useFormat } from '../../../features/format/index.ts';
import { useText } from '../../../locales/index.ts';
import { EntryCardFrame } from './EntryCardFrame.tsx';
import { EntryCardHeader } from './EntryCardHeader.tsx';
import { LastWeighIn } from './LastWeighIn.tsx';
import { StatRow } from './StatRow.tsx';

export interface EntryCardProps {
  dexNo: number;
  user: ChartUser;
  stats: Stats;
  period: Period;
  partner: ReactNode;
}

export const EntryCard = ({ dexNo, user, stats, period, partner }: EntryCardProps) => {
  const text = useText('chart.entryCard');
  const { formatWeight, formatChange, formatChangePercent, formatShortDate } = useFormat();

  const weightOn = ({ date, weightKg }: DatedWeight) => (
    <>
      {formatWeight(weightKg)}
      <span className="text-dex-ink-muted font-normal"> · {formatShortDate(date)}</span>
    </>
  );

  return (
    <EntryCardFrame>
      <EntryCardHeader dexNo={dexNo} user={user} partner={partner}>
        <div className="flex flex-col items-end text-right">
          <span className="text-2xl leading-tight font-extrabold tabular-nums">
            {formatWeight(stats.latest.weightKg)}
          </span>
          <span className="text-sm">
            <WeightChange changeKg={stats.changeKg}>
              {formatChange(stats.changeKg)} ({formatChangePercent(stats.changePercent)})
            </WeightChange>{' '}
            <span className="text-dex-ink-muted">{text.changeIn[period]}</span>
          </span>
        </div>
      </EntryCardHeader>
      <dl className="flex flex-col gap-1 text-sm">
        <StatRow label={text.averagePerMonth}>{formatChange(stats.averagePerMonthKg)}</StatRow>
        <StatRow label={text.lowest}>{weightOn(stats.lowest)}</StatRow>
        <StatRow label={text.highest}>{weightOn(stats.highest)}</StatRow>
        {user.daysSinceLastEntry !== null && (
          <LastWeighIn daysSinceLastEntry={user.daysSinceLastEntry} />
        )}
      </dl>
    </EntryCardFrame>
  );
};
