import { LogOut, Pencil } from 'lucide-react';
import { Avatar } from '../../../components/avatar/Avatar.tsx';
import { Button } from '../../../components/button/Button.tsx';
import { useText } from '../../../lib/i18n/index.ts';

export interface ProfileCardProps {
  username: string;
  art: string | null;
  signingOut: boolean;
  signOutFailed: boolean;
  onChoosePartner: () => void;
  onSignOut: () => void;
}

export const ProfileCard = ({
  username,
  art,
  signingOut,
  signOutFailed,
  onChoosePartner,
  onSignOut,
}: ProfileCardProps) => {
  const text = useText('home.profileMenu');
  const actions = useText('common.actions');

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        aria-label={actions.choosePartner}
        onClick={onChoosePartner}
        className="focus-visible:outline-dex-ink relative min-h-11 min-w-11 rounded-full focus-visible:outline-3 focus-visible:outline-offset-2"
      >
        <Avatar name={username} art={art} />
        <span
          aria-hidden="true"
          className="bg-dex-paper border-dex-line text-dex-ink absolute -right-0.5 -bottom-0.5 flex size-6 items-center justify-center rounded-full border"
        >
          <Pencil size={13} />
        </span>
      </button>
      <p className="text-xl font-extrabold break-words">{username}</p>
      <Button variant="secondary" className="w-full" disabled={signingOut} onClick={onSignOut}>
        <LogOut size={20} aria-hidden="true" />
        {text.signOut}
      </Button>
      {signOutFailed && (
        <p role="alert" className="text-dex-red-text text-sm font-semibold">
          {text.signOutFailed}
        </p>
      )}
    </div>
  );
};
