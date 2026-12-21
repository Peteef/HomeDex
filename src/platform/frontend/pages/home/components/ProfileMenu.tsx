import { useRef } from 'react';
import type { ToggleEvent } from 'react';
import { classNames } from '../../../components/classNames.ts';
import { PROFILE_BUTTON_ANCHOR } from '../internal/profileAnchor.ts';
import { ProfileCard } from './ProfileCard.tsx';
import type { ProfileCardProps } from './ProfileCard.tsx';

export interface ProfileMenuProps extends ProfileCardProps {
  id: string;
  onToggle: (open: boolean) => void;
}

const SHEET_ON_PHONES_PANEL_FROM_SM =
  'inset-x-0 top-auto bottom-0 w-full max-w-none rounded-t-panel border-t-dex-red border-t-6 backdrop:bg-dex-shade/50 motion-safe:animate-rise safe-area-sheet pt-4 sm:inset-auto sm:mt-2 sm:w-72 sm:rounded-panel sm:border sm:border-dex-line sm:p-4 sm:backdrop:bg-transparent sm:[position-area:bottom_span-left]';

export const ProfileMenu = ({ id, onToggle, onChoosePartner, ...card }: ProfileMenuProps) => {
  const menuRef = useRef<HTMLDivElement>(null);

  const reportToggle = (event: ToggleEvent<HTMLDivElement>): void => {
    onToggle(event.newState === 'open');
  };

  const closeAndChoosePartner = (): void => {
    menuRef.current?.hidePopover();
    onChoosePartner();
  };

  return (
    <div
      ref={menuRef}
      id={id}
      popover="auto"
      role="dialog"
      aria-label={card.username}
      onToggle={reportToggle}
      style={{ positionAnchor: PROFILE_BUTTON_ANCHOR }}
      className={classNames(
        'bg-dex-paper text-dex-ink shadow-panel m-0 p-0',
        SHEET_ON_PHONES_PANEL_FROM_SM,
      )}
    >
      <ProfileCard {...card} onChoosePartner={closeAndChoosePartner} />
    </div>
  );
};
