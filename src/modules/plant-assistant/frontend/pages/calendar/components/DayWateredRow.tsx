import { Check } from 'lucide-react';
import type { CalendarWatering } from '../../../features/calendar/index.ts';
import { DAY_ROW_CLASSES } from '../internal/dayStyles.ts';

export interface DayWateredRowProps {
  plant: CalendarWatering;
  onOpen: (plant: CalendarWatering) => void;
}

const CHECK_SIZE = 18;

export const DayWateredRow = ({ plant, onOpen }: DayWateredRowProps) => {
  const open = (): void => {
    onOpen(plant);
  };

  return (
    <li>
      <button type="button" onClick={open} className={`${DAY_ROW_CLASSES} text-dex-ink-muted`}>
        <Check size={CHECK_SIZE} aria-hidden className="shrink-0" />
        <span className="max-w-full min-w-0 flex-1 text-base font-bold break-words">
          {plant.name}
        </span>
      </button>
    </li>
  );
};
