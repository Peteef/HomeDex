import { useFormat } from '../../../features/format/index.ts';
import { SeriesMark } from './SeriesMark.tsx';
import type { WeighIn } from '../internal/chartRows.ts';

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
        <span className="text-dex-ink-muted tabular-nums">{formatChange(entry.changeKg)}</span>
      </span>
      {entry.note !== null && (
        <span className="text-dex-ink-muted pl-6 break-words">{entry.note}</span>
      )}
    </li>
  );
};
