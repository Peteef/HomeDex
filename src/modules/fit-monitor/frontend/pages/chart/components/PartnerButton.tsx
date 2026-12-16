import { Pencil } from 'lucide-react';
import { useText } from '../../../locales/index.ts';
import { PartnerMark } from './PartnerMark.tsx';

export interface PartnerButtonProps {
  username: string;
  colour: number;
  src: string | null;
  onPress: () => void;
}

export const PartnerButton = ({ username, colour, src, onPress }: PartnerButtonProps) => {
  const actions = useText('common.actions');

  return (
    <button
      type="button"
      aria-label={actions.choosePartner}
      onClick={onPress}
      className="focus-visible:outline-dex-ink relative min-h-11 min-w-11 shrink-0 rounded-full focus-visible:outline-3 focus-visible:outline-offset-2"
    >
      <PartnerMark username={username} colour={colour} src={src} />
      <span
        aria-hidden
        className="bg-dex-paper border-dex-line text-dex-ink absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border"
      >
        <Pencil size={11} />
      </span>
    </button>
  );
};
