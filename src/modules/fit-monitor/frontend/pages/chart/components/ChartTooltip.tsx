import { useFormat } from '../../../features/format/index.ts';
import type { WeighIn } from '../internal/chartRows.ts';
import { ChartTooltipItem } from './ChartTooltipItem.tsx';

export interface ChartTooltipProps {
  date: string;
  weighIns: WeighIn[];
}

export const ChartTooltip = ({ date, weighIns }: ChartTooltipProps) => {
  const { formatDate } = useFormat();

  return (
    <div className="bg-dex-surface text-dex-ink border-dex-line shadow-panel flex max-w-64 flex-col gap-2 rounded-xl border p-3 text-sm">
      <p className="font-bold">{formatDate(date)}</p>
      <ul className="flex flex-col gap-2">
        {weighIns.map((weighIn) => (
          <ChartTooltipItem key={weighIn.user.id} weighIn={weighIn} />
        ))}
      </ul>
    </div>
  );
};
