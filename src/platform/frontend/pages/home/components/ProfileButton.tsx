import { SmallAvatar } from '../../../components/avatar/SmallAvatar.tsx';
import { useText } from '../../../lib/i18n/index.ts';
import { PROFILE_BUTTON_ANCHOR } from '../internal/profileAnchor.ts';

export interface ProfileButtonProps {
  username: string;
  art: string | null;
  menuId: string;
  expanded: boolean;
}

export const ProfileButton = ({ username, art, menuId, expanded }: ProfileButtonProps) => {
  const text = useText('home.profileButton');

  return (
    <button
      type="button"
      popoverTarget={menuId}
      aria-haspopup="dialog"
      aria-expanded={expanded}
      aria-label={text.label}
      style={{ anchorName: PROFILE_BUTTON_ANCHOR }}
      className="focus-visible:outline-dex-ink flex min-h-11 min-w-11 items-center justify-center rounded-full focus-visible:outline-3 focus-visible:outline-offset-2"
    >
      <SmallAvatar name={username} art={art} />
    </button>
  );
};
