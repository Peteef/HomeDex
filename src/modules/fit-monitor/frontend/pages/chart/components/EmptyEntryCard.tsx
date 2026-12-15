import type { ReactNode } from 'react';
import type { ChartUser } from '../../../../shared/api.ts';
import { useText } from '../../../locales/index.ts';
import { EntryCardFrame } from './EntryCardFrame.tsx';
import { EntryCardHeader } from './EntryCardHeader.tsx';
import { LastWeighIn } from './LastWeighIn.tsx';

export interface EmptyEntryCardProps {
  dexNo: number;
  user: ChartUser;
  partner: ReactNode;
}

export const EmptyEntryCard = ({ dexNo, user, partner }: EmptyEntryCardProps) => {
  const text = useText('chart.emptyEntryCard');

  return (
    <EntryCardFrame>
      <EntryCardHeader dexNo={dexNo} user={user} partner={partner} />
      {user.daysSinceLastEntry === null ? (
        <p className="text-dex-ink-muted text-sm">{text.noWeightsYet}</p>
      ) : (
        <>
          <p className="text-dex-ink-muted text-sm">{text.noWeightsInPeriod}</p>
          <dl className="flex flex-col gap-1 text-sm">
            <LastWeighIn daysSinceLastEntry={user.daysSinceLastEntry} />
          </dl>
        </>
      )}
    </EntryCardFrame>
  );
};
