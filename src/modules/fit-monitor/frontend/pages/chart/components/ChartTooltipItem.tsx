import { WeightChange } from '../../../components/weight-change/WeightChange.tsx';
import { useFormat } from '../../../features/format/index.ts';
import type { WeighIn } from '../internal/chartRows.ts';
import { SeriesMark } from './SeriesMark.tsx';

export interface ChartTooltipItemProps {
  weighIn: WeighIn;
}

export const ChartTooltipItem = ({ weighIn: { user, entry } }: ChartTooltipItemProps) => {
  const { formatChange, formatWeight } = useFormat();

  return (
    <li className="flex flex-col gap-0.5">
      <span className="flex items-center gap-2">
        <SeriesMark colour={user.colour} />
        <span className="font-bold">{user.username}</span>
        <span className="tabular-nums">{formatWeight(entry.weightKg)}</span>
        <WeightChange changeKg={entry.changeKg}>{formatChange(entry.changeKg)}</WeightChange>
      </span>
      {entry.note !== null && (
        <span className="text-dex-ink-muted pl-6 break-words">{entry.note}</span>
      )}
    </li>
  );
};
