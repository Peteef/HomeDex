import { PERIODS } from '../../../../shared/periods.ts';
import type { Period } from '../../../../shared/periods.ts';
import { useText } from '../../../locales/index.ts';

export interface PeriodButtonsProps {
  period: Period;
  onChoose: (period: Period) => void;
}

const BUTTON_CLASSES =
  'focus-visible:outline-dex-ink focus-visible:ring-dex-paper min-h-11 min-w-11 grow rounded-full px-3 text-sm font-bold transition-colors focus-visible:ring-2 focus-visible:outline-3 focus-visible:outline-offset-2';

const CHOSEN_CLASSES = 'bg-dex-ink text-dex-paper';
const OTHER_CLASSES = 'bg-dex-paper text-dex-ink hover:bg-dex-surface';

export const PeriodButtons = ({ period, onChoose }: PeriodButtonsProps) => {
  const text = useText('chart.periodButtons');

  return (
    <div role="group" aria-label={text.label} className="flex grow gap-1 lg:grow-0">
      {PERIODS.map((each) => (
        <button
          key={each}
          type="button"
          aria-pressed={each === period}
          className={`${BUTTON_CLASSES} ${each === period ? CHOSEN_CLASSES : OTHER_CLASSES}`}
          onClick={() => {
            onChoose(each);
          }}
        >
          {text.periods[each]}
        </button>
      ))}
    </div>
  );
};
