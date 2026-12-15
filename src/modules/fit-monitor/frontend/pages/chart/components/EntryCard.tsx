import type { ReactNode } from 'react';
import type { DatedWeight, ShownUser, Stats } from '../../../../shared/api.ts';
import type { Period } from '../../../../shared/periods.ts';
import { WeightChange } from '../../../components/weight-change/WeightChange.tsx';
import { useFormat } from '../../../features/format/index.ts';
import { useText } from '../../../locales/index.ts';
import { EntryCardFrame } from './EntryCardFrame.tsx';
import { EntryCardHeader } from './EntryCardHeader.tsx';
import { LastWeighIn } from './LastWeighIn.tsx';
import { StatRow } from './StatRow.tsx';

export interface EntryCardProps {
  user: ShownUser;
  stats: Stats;
  daysSinceLastEntry: number;
  period: Period;
  partner: ReactNode;
}

export const EntryCard = ({ user, stats, daysSinceLastEntry, period, partner }: EntryCardProps) => {
  const text = useText('chart.entryCard');
  const { formatWeight, formatChange, formatChangePercent, formatShortDate } = useFormat();

  const weightOn = ({ date, weightKg }: DatedWeight) => (
    <>
      {formatWeight(weightKg)}
      <span className="text-dex-ink-muted block text-xs font-normal">{formatShortDate(date)}</span>
    </>
  );

  return (
    <EntryCardFrame>
      <EntryCardHeader user={user} partner={partner}>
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
        <StatRow label={text.changePerMonth}>
          <WeightChange changeKg={stats.averagePerMonthKg}>
            {formatChange(stats.averagePerMonthKg)}
          </WeightChange>
        </StatRow>
        <StatRow label={text.lowest}>{weightOn(stats.lowest)}</StatRow>
        <StatRow label={text.highest}>{weightOn(stats.highest)}</StatRow>
        <LastWeighIn daysSinceLastEntry={daysSinceLastEntry} />
      </dl>
    </EntryCardFrame>
  );
};
