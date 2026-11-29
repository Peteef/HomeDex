import { UrgencyLabel } from '../../../components/urgency-label/UrgencyLabel.tsx';
import type { CalendarPlant } from '../../../features/calendar/index.ts';
import { DESKTOP_NAME_CLASSES, plantNameClasses } from '../internal/dayStyles.ts';

export interface DesktopPlantNameProps {
  plant: CalendarPlant;
  onOpen: (plant: CalendarPlant) => void;
}

export const DesktopPlantName = ({ plant, onOpen }: DesktopPlantNameProps) => {
  const open = (): void => {
    onOpen(plant);
  };

  return (
    <li>
      <button
        type="button"
        onClick={open}
        className={`${DESKTOP_NAME_CLASSES} ${plantNameClasses(plant)}`}
      >
        <span className="truncate">{plant.name}</span>
        <span className="sr-only">
          {', '}
          <UrgencyLabel urgency={plant.urgency} daysUntil={plant.daysUntil} />
        </span>
      </button>
    </li>
  );
};
