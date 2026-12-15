import type { ReactNode } from 'react';
import type { ShownUser } from '../../../../shared/api.ts';
import { useText } from '../../../locales/index.ts';
import { EntryCardFrame } from './EntryCardFrame.tsx';
import { EntryCardHeader } from './EntryCardHeader.tsx';

export interface NoWeightsYetEntryCardProps {
  dexNo: number;
  user: ShownUser;
  partner: ReactNode;
}

export const NoWeightsYetEntryCard = ({ dexNo, user, partner }: NoWeightsYetEntryCardProps) => {
  const text = useText('chart.noWeightsYetEntryCard');

  return (
    <EntryCardFrame>
      <EntryCardHeader dexNo={dexNo} user={user} partner={partner} />
      <p className="text-dex-ink-muted text-sm">{text.message}</p>
    </EntryCardFrame>
  );
};
