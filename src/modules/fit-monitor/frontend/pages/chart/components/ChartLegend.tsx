import { AssetImage } from '#platform/frontend';
import type { ChartUser } from '../../../../shared/api.ts';
import { useText } from '../../../locales/index.ts';
import { SeriesMark } from './SeriesMark.tsx';

export interface ChartLegendProps {
  users: ChartUser[];
  partnerArtOf: (user: ChartUser) => string | null;
}

export const ChartLegend = ({ users, partnerArtOf }: ChartLegendProps) => {
  const text = useText('chart.chartLegend');

  const renderPartner = (user: ChartUser) => {
    const src = partnerArtOf(user);

    if (src === null) {
      return null;
    }

    return <AssetImage src={src} className="size-6 object-contain" />;
  };

  return (
    <ul aria-label={text.label} className="flex flex-wrap justify-center gap-x-5 gap-y-1 pt-2">
      {users.map((user) => (
        <li
          key={user.id}
          className="text-dex-ink flex min-h-6 items-center gap-2 text-sm font-bold"
        >
          <SeriesMark colour={user.colour} />
          {renderPartner(user)}
          {user.username}
        </li>
      ))}
    </ul>
  );
};
