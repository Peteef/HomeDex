import { AssetImage } from '../../../components/asset-image/AssetImage.tsx';
import { classNames } from '../../../components/classNames.ts';
import { useText } from '../../../lib/i18n/index.ts';

export interface PartnerChoiceProps {
  slot: number;
  art: string;
  chosen: boolean;
  disabled: boolean;
  onChoose: (slot: number) => void;
}

export const PartnerChoice = ({ slot, art, chosen, disabled, onChoose }: PartnerChoiceProps) => {
  const text = useText('home.partnerChoice');

  return (
    <button
      type="button"
      aria-pressed={chosen}
      aria-label={text.label({ slot })}
      disabled={disabled}
      className={classNames(
        'focus-visible:outline-dex-ink rounded-panel text-dex-ink-muted group flex aspect-square min-h-11 min-w-11 items-center justify-center border-3 p-1 transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
        chosen
          ? 'border-dex-ink bg-dex-surface'
          : 'bg-dex-surface/60 hover:bg-dex-surface border-transparent',
      )}
      onClick={() => {
        onChoose(slot);
      }}
    >
      <span className="font-bold group-has-[img]:hidden">{slot}</span>
      <AssetImage src={art} className="size-full object-contain" />
    </button>
  );
};
