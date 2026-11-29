import { UrgencyLabel } from '../../../components/urgency-label/UrgencyLabel.tsx';
import type { CalendarPlant } from '../../../features/calendar/index.ts';
import { DAY_ROW_CLASSES } from '../internal/dayStyles.ts';

export interface DayPlantRowProps {
  plant: CalendarPlant;
  onOpen: (plant: CalendarPlant) => void;
}

export const DayPlantRow = ({ plant, onOpen }: DayPlantRowProps) => {
  const open = (): void => {
    onOpen(plant);
  };

  return (
    <li>
      <button type="button" onClick={open} className={DAY_ROW_CLASSES}>
        <span className="flex min-w-0 flex-1 flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <span className="text-dex-ink max-w-full text-base font-bold break-words">
            {plant.name}
          </span>
          <span className="shrink-0">
            <UrgencyLabel urgency={plant.urgency} daysUntil={plant.daysUntil} />
          </span>
        </span>
      </button>
    </li>
  );
};
