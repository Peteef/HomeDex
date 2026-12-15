import type { ShownUser } from '../../../../shared/api.ts';
import { useText } from '../../../locales/index.ts';
import { SeriesMark } from './SeriesMark.tsx';

export interface ChartLegendProps {
  users: ShownUser[];
}

export const ChartLegend = ({ users }: ChartLegendProps) => {
  const text = useText('chart.chartLegend');

  return (
    <ul aria-label={text.label} className="flex flex-wrap justify-center gap-x-5 gap-y-1 pt-2">
      {users.map((user) => (
        <li key={user.id} className="text-dex-ink flex items-center gap-2 text-sm font-bold">
          <SeriesMark colour={user.colour} />
          {user.username}
        </li>
      ))}
    </ul>
  );
};
