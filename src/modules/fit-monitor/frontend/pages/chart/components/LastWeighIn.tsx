import { CircleAlert } from 'lucide-react';
import { REMINDER_AFTER_DAYS } from '../../../../shared/limits.ts';
import { useFormat } from '../../../features/format/index.ts';
import { useText } from '../../../locales/index.ts';
import { StatRow } from './StatRow.tsx';

export interface LastWeighInProps {
  daysSinceLastEntry: number;
}

const LATE_CLASSES = 'text-dex-red-text inline-flex items-center gap-1';
const ON_TIME_CLASSES = 'text-dex-ink';

export const LastWeighIn = ({ daysSinceLastEntry }: LastWeighInProps) => {
  const text = useText('chart.lastWeighIn');
  const { formatDaysAgo } = useFormat();
  const isLate = daysSinceLastEntry >= REMINDER_AFTER_DAYS;

  return (
    <StatRow label={text.label}>
      <span className={isLate ? LATE_CLASSES : ON_TIME_CLASSES}>
        {isLate && <CircleAlert size={14} aria-hidden className="shrink-0 self-center" />}
        {formatDaysAgo(daysSinceLastEntry)}
      </span>
    </StatRow>
  );
};
