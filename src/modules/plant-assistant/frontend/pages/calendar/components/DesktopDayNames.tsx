import type { CalendarDay, CalendarWatering } from '../../../features/calendar/index.ts';
import { useText } from '../../../locales/index.ts';
import type { CalendarFormat } from '../internal/calendarFormat.ts';
import { DESKTOP_FOCUS_CLASSES } from '../internal/dayStyles.ts';
import { DesktopPlantName } from './DesktopPlantName.tsx';
import { DesktopWateredName } from './DesktopWateredName.tsx';

export interface DesktopDayNamesProps {
  day: CalendarDay;
  format: CalendarFormat;
  onOpen: (plant: CalendarWatering) => void;
  onShowDay: (date: string) => void;
}

const NAMES_PER_DAY = 3;

// The names are small buttons, below the 44 pt rule, so a day holds a few of them and each opens
// its plant in one click. The plants still to water come before the watered ones.
export const DesktopDayNames = ({ day, format, onOpen, onShowDay }: DesktopDayNamesProps) => {
  const text = useText('calendar.monthGrid');
  const shownPlants = day.plants.slice(0, NAMES_PER_DAY);
  const shownWatered = day.watered.slice(0, NAMES_PER_DAY - shownPlants.length);
  const hiddenCount = day.plants.length + day.watered.length - NAMES_PER_DAY;

  const showDay = (): void => {
    onShowDay(day.date);
  };

  return (
    <>
      <ul className="flex flex-col">
        {shownPlants.map((plant) => (
          <DesktopPlantName key={plant.id} plant={plant} onOpen={onOpen} />
        ))}
        {shownWatered.map((plant) => (
          <DesktopWateredName key={plant.id} plant={plant} onOpen={onOpen} />
        ))}
      </ul>
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={showDay}
          className={`${DESKTOP_FOCUS_CLASSES} text-dex-ink-muted hover:text-dex-ink min-h-7 rounded-md px-1 text-xs font-bold underline underline-offset-2`}
        >
          {text.more({ count: hiddenCount })}
          <span className="sr-only">{text.moreOn({ date: format.fullDate(day.date) })}</span>
        </button>
      )}
    </>
  );
};
