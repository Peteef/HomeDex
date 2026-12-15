import { Check } from 'lucide-react';
import { useText } from '../../../locales/index.ts';

export interface TrendSwitchProps {
  on: boolean;
  onToggle: (on: boolean) => void;
}

const BOX_CLASSES =
  'border-dex-field-border peer-checked:bg-dex-ink peer-checked:border-dex-ink text-dex-paper peer-focus-visible:outline-dex-ink flex size-5 shrink-0 items-center justify-center rounded-md border-2 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2';

export const TrendSwitch = ({ on, onToggle }: TrendSwitchProps) => {
  const text = useText('chart.trendSwitch');

  return (
    <label className="bg-dex-surface/90 border-dex-line text-dex-ink hover:bg-dex-surface flex min-h-11 min-w-11 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm font-bold transition-colors">
      <input
        type="checkbox"
        className="peer sr-only"
        checked={on}
        onChange={(event) => {
          onToggle(event.target.checked);
        }}
      />
      <span aria-hidden className={BOX_CLASSES}>
        {on && <Check size={14} strokeWidth={3} />}
      </span>
      {text.label}
    </label>
  );
};
