import type { Entry } from '../../../../shared/api.ts';
import { WeightChange } from '../../../components/weight-change/WeightChange.tsx';
import { useFormat } from '../../../features/format/index.ts';

export interface MobileEntrySummaryProps {
  entry: Entry;
}

const MUTED_CLASSES = 'text-dex-ink-muted text-sm';

export const MobileEntrySummary = ({ entry }: MobileEntrySummaryProps) => {
  const { formatChange, formatDate, formatWeight } = useFormat();

  return (
    <span className="grid w-full grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1">
      <span className="text-dex-ink min-w-0 text-base font-bold">{formatDate(entry.date)}</span>
      <span className="text-dex-ink text-right text-base font-extrabold whitespace-nowrap tabular-nums">
        {formatWeight(entry.weightKg)}
      </span>
      <span className={`${MUTED_CLASSES} min-w-0 font-semibold break-words`}>{entry.note}</span>
      <span className="text-right text-sm font-bold whitespace-nowrap tabular-nums">
        <WeightChange changeKg={entry.changeKg} text={formatChange(entry.changeKg)} />
      </span>
    </span>
  );
};
