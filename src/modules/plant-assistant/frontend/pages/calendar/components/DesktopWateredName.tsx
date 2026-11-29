import { Check } from 'lucide-react';
import type { CalendarWatering } from '../../../features/calendar/index.ts';
import { useText } from '../../../locales/index.ts';
import { DESKTOP_NAME_CLASSES } from '../internal/dayStyles.ts';

export interface DesktopWateredNameProps {
  plant: CalendarWatering;
  onOpen: (plant: CalendarWatering) => void;
}

const CHECK_SIZE = 12;

export const DesktopWateredName = ({ plant, onOpen }: DesktopWateredNameProps) => {
  const text = useText('calendar.monthGrid');

  const open = (): void => {
    onOpen(plant);
  };

  return (
    <li>
      <button
        type="button"
        onClick={open}
        className={`${DESKTOP_NAME_CLASSES} border-dex-green-text text-dex-ink-muted`}
      >
        <Check size={CHECK_SIZE} aria-hidden className="shrink-0" />
        <span className="truncate">{plant.name}</span>
        <span className="sr-only">{text.wateredPlant}</span>
      </button>
    </li>
  );
};
