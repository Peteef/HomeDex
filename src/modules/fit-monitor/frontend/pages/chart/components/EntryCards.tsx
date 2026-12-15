import type { ReactNode } from 'react';
import type { ChartUser } from '../../../../shared/api.ts';
import type { Period } from '../../../../shared/periods.ts';
import { useText } from '../../../locales/index.ts';
import { dexOrder } from '../internal/dexOrder.ts';
import type { DexEntry } from '../internal/dexOrder.ts';
import { EmptyEntryCard } from './EmptyEntryCard.tsx';
import { EntryCard } from './EntryCard.tsx';
import { NoWeightsYetEntryCard } from './NoWeightsYetEntryCard.tsx';

export interface EntryCardsProps {
  users: ChartUser[];
  period: Period;
  partnerOf: (user: ChartUser) => ReactNode;
}

export const EntryCards = ({ users, period, partnerOf }: EntryCardsProps) => {
  const text = useText('chart.entryCards');

  const card = ({ dexNo, user }: DexEntry) => {
    const partner = partnerOf(user);

    if (user.daysSinceLastEntry === null) {
      return <NoWeightsYetEntryCard dexNo={dexNo} user={user} partner={partner} />;
    }

    if (user.stats === null) {
      return (
        <EmptyEntryCard
          dexNo={dexNo}
          user={user}
          daysSinceLastEntry={user.daysSinceLastEntry}
          partner={partner}
        />
      );
    }

    return (
      <EntryCard
        dexNo={dexNo}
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
      {dexOrder(users).map((entry) => (
        <li key={entry.user.id}>{card(entry)}</li>
      ))}
    </ul>
  );
};
