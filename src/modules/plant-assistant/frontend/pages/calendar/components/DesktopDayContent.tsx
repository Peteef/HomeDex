import type { CalendarDay, CalendarWatering } from '../../../features/calendar/index.ts';
import { useText } from '../../../locales/index.ts';
import type { CalendarFormat } from '../internal/calendarFormat.ts';
import { DESKTOP_FOCUS_CLASSES } from '../internal/dayStyles.ts';
import { DesktopDayNumber } from './DesktopDayNumber.tsx';
import { DesktopPlantName } from './DesktopPlantName.tsx';
import { DesktopWateredName } from './DesktopWateredName.tsx';

export interface DesktopDayContentProps {
  day: CalendarDay;
  format: CalendarFormat;
  onOpen: (plant: CalendarWatering) => void;
  onShowDay: (date: string) => void;
}

// The names and "+N more" are 24 px buttons, below the 44 pt rule, so a six-week month fits one
// screen and each name opens its plant in one click. "+N more" shares the row of the day's number.
const NAMES_PER_DAY = 2;

export const DesktopDayContent = ({ day, format, onOpen, onShowDay }: DesktopDayContentProps) => {
  const text = useText('calendar.monthGrid');
  const shownPlants = day.plants.slice(0, NAMES_PER_DAY);
  const shownWatered = day.watered.slice(0, NAMES_PER_DAY - shownPlants.length);
  const hiddenCount = day.plants.length + day.watered.length - NAMES_PER_DAY;

  const showDay = (): void => {
    onShowDay(day.date);
  };

  return (
    <>
      <div className="flex items-center justify-between gap-1">
        <DesktopDayNumber day={day} format={format} />
        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={showDay}
            className={`${DESKTOP_FOCUS_CLASSES} text-dex-ink-muted hover:text-dex-ink h-6 rounded-md px-1 text-xs font-bold underline underline-offset-2`}
          >
            {text.more({ count: hiddenCount })}
            <span className="sr-only">{text.moreOn({ date: format.fullDate(day.date) })}</span>
          </button>
        )}
      </div>
      <ul className="flex flex-col">
        {shownPlants.map((plant) => (
          <DesktopPlantName key={plant.id} plant={plant} onOpen={onOpen} />
        ))}
        {shownWatered.map((plant) => (
          <DesktopWateredName key={plant.id} plant={plant} onOpen={onOpen} />
        ))}
      </ul>
    </>
  );
};
