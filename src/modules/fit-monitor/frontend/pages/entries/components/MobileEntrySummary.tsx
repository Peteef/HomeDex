import type { Entry } from '../../../../shared/api.ts';
import { useFormat } from '../../../features/format/index.ts';

export interface MobileEntrySummaryProps {
  entry: Entry;
}

const MUTED_CLASSES = 'text-dex-ink-muted text-sm';

// The spaces between the parts keep the words apart in the accessible name; the grid ignores them.
export const MobileEntrySummary = ({ entry }: MobileEntrySummaryProps) => {
  const { formatChange, formatDate, formatWeight } = useFormat();

  return (
    <span className="grid w-full grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1">
      <span className="text-dex-ink min-w-0 text-base font-bold">{formatDate(entry.date)}</span>{' '}
      <span className="text-dex-ink text-right text-base font-extrabold whitespace-nowrap tabular-nums">
        {formatWeight(entry.weightKg)}
      </span>{' '}
      <span className={`${MUTED_CLASSES} min-w-0 font-semibold break-words`}>{entry.note}</span>{' '}
      <span className={`${MUTED_CLASSES} text-right font-bold whitespace-nowrap tabular-nums`}>
        {formatChange(entry.changeKg)}
      </span>
    </span>
  );
};
