import type { ReactNode } from 'react';
import type { ShownUser } from '../../../../shared/api.ts';
import { useText } from '../../../locales/index.ts';
import { formatDexNo } from '../internal/dexOrder.ts';

export interface EntryCardHeaderProps {
  dexNo: number;
  user: ShownUser;
  partner: ReactNode;
  children?: ReactNode;
}

export const EntryCardHeader = ({ dexNo, user, partner, children }: EntryCardHeaderProps) => {
  const text = useText('chart.entryCardHeader');

  return (
    <header className="flex items-center gap-3">
      {partner}
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="text-dex-ink flex items-baseline gap-2 text-base leading-tight font-extrabold">
          <span className="truncate">{user.username}</span>
          {user.isYou && <span className="text-dex-ink-muted text-xs font-bold">{text.you}</span>}
        </h3>
        <span className="text-dex-ink-muted text-xs font-bold tabular-nums">
          {text.dexNumber({ number: formatDexNo(dexNo) })}
        </span>
      </div>
      {children}
    </header>
  );
};
