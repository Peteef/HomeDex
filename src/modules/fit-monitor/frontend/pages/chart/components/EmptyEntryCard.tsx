import type { ReactNode } from 'react';
import type { ShownUser } from '../../../../shared/api.ts';
import { useText } from '../../../locales/index.ts';
import { EntryCardFrame } from './EntryCardFrame.tsx';
import { EntryCardHeader } from './EntryCardHeader.tsx';
import { LastWeighIn } from './LastWeighIn.tsx';

export interface EmptyEntryCardProps {
  dexNo: number;
  user: ShownUser;
  daysSinceLastEntry: number;
  partner: ReactNode;
}

export const EmptyEntryCard = ({
  dexNo,
  user,
  daysSinceLastEntry,
  partner,
}: EmptyEntryCardProps) => {
  const text = useText('chart.emptyEntryCard');

  return (
    <EntryCardFrame>
      <EntryCardHeader dexNo={dexNo} user={user} partner={partner} />
      <p className="text-dex-ink-muted text-sm">{text.message}</p>
      <dl className="flex flex-col gap-1 text-sm">
        <LastWeighIn daysSinceLastEntry={daysSinceLastEntry} />
      </dl>
    </EntryCardFrame>
  );
};
