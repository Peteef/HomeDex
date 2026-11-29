export interface QuickPostponeOptionProps {
  days: number;
  label: string;
  checked: boolean;
  disabled: boolean;
  onChoose: (days: number) => void;
}

const QUICK_POSTPONE_NAME = 'quick-postpone-days';

const OPTION_CLASSES =
  'border-dex-field-border text-dex-ink bg-dex-surface/90 hover:bg-dex-surface has-checked:bg-dex-ink has-checked:text-dex-paper has-checked:border-dex-ink has-focus-visible:outline-dex-ink relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border px-3 text-base font-bold transition-colors has-disabled:cursor-not-allowed has-disabled:opacity-60 has-focus-visible:outline-3 has-focus-visible:outline-offset-2';

export const QuickPostponeOption = ({
  days,
  label,
  checked,
  disabled,
  onChoose,
}: QuickPostponeOptionProps) => {
  const choose = (): void => {
    onChoose(days);
  };

  return (
    <label className={OPTION_CLASSES}>
      <input
        type="radio"
        name={QUICK_POSTPONE_NAME}
        value={days}
        checked={checked}
        disabled={disabled}
        className="absolute inset-0 cursor-pointer appearance-none rounded-full opacity-0 disabled:cursor-not-allowed"
        onChange={choose}
      />
      {label}
    </label>
  );
};
