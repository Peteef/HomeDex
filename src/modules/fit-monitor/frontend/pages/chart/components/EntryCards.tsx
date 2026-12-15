import type { ReactNode } from 'react';
import type { ChartUser } from '../../../../shared/api.ts';
import type { Period } from '../../../../shared/periods.ts';
import { useText } from '../../../locales/index.ts';
import { sortByUsername } from '../internal/sortByUsername.ts';
import { EmptyEntryCard } from './EmptyEntryCard.tsx';
import { EntryCard } from './EntryCard.tsx';

export interface EntryCardsProps {
  users: ChartUser[];
  period: Period;
  partnerOf: (user: ChartUser) => ReactNode;
}

type WeighedInUser = ChartUser & { daysSinceLastEntry: number };

const hasWeighedIn = (user: ChartUser): user is WeighedInUser => user.daysSinceLastEntry !== null;

export const EntryCards = ({ users, period, partnerOf }: EntryCardsProps) => {
  const text = useText('chart.entryCards');

  const card = (user: WeighedInUser) => {
    const partner = partnerOf(user);

    if (user.stats === null) {
      return (
        <EmptyEntryCard
          user={user}
          daysSinceLastEntry={user.daysSinceLastEntry}
          partner={partner}
        />
      );
    }

    return (
      <EntryCard
        user={user}
        stats={user.stats}
        daysSinceLastEntry={user.daysSinceLastEntry}
        period={period}
        partner={partner}
      />
    );
  };

  return (
    <ul
      aria-label={text.label}
      className="grid grid-cols-1 gap-3 lg:grid-cols-[repeat(auto-fill,minmax(18rem,1fr))]"
    >
      {sortByUsername(users)
        .filter(hasWeighedIn)
        .map((user) => (
          <li key={user.id}>{card(user)}</li>
        ))}
    </ul>
  );
};
