import { useText } from '../../../locales/index.ts';

export interface PartnerChoiceProps {
  slot: number;
  src: string;
  chosen: boolean;
  disabled: boolean;
  onChoose: (slot: number) => void;
  onMissing: (slot: number) => void;
}

const CHOICE_CLASSES =
  'focus-visible:outline-dex-ink flex aspect-square min-h-11 min-w-11 items-center justify-center rounded-panel border-3 p-1 transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60';

const CHOSEN_CLASSES = 'border-dex-ink bg-dex-surface';
const OTHER_CLASSES = 'border-transparent bg-dex-surface/60 hover:bg-dex-surface';

export const PartnerChoice = ({
  slot,
  src,
  chosen,
  disabled,
  onChoose,
  onMissing,
}: PartnerChoiceProps) => {
  const text = useText('chart.partnerChoice');

  return (
    <button
      type="button"
      aria-pressed={chosen}
      aria-label={text.label({ slot })}
      disabled={disabled}
      className={`${CHOICE_CLASSES} ${chosen ? CHOSEN_CLASSES : OTHER_CLASSES}`}
      onClick={() => {
        onChoose(slot);
      }}
    >
      <img
        src={src}
        alt=""
        onError={() => {
          onMissing(slot);
        }}
        className="size-full object-contain"
      />
    </button>
  );
};
