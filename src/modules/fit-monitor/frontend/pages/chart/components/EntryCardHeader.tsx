import type { ReactNode } from 'react';
import type { ShownUser } from '../../../../shared/api.ts';
import { useText } from '../../../locales/index.ts';

export interface EntryCardHeaderProps {
  user: ShownUser;
  partner: ReactNode;
  children?: ReactNode;
}

export const EntryCardHeader = ({ user, partner, children }: EntryCardHeaderProps) => {
  const text = useText('chart.entryCardHeader');

  return (
    <header className="flex items-center gap-3">
      {partner}
      <h3 className="text-dex-ink flex min-w-0 flex-1 items-baseline gap-2 text-base leading-tight font-extrabold">
        <span className="truncate">{user.username}</span>
        {user.isYou && <span className="text-dex-ink-muted text-xs font-bold">{text.you}</span>}
      </h3>
      {children}
    </header>
  );
};
