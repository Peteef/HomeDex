import type { CalendarDay, CalendarWatering } from '../../../features/calendar/index.ts';
import type { CalendarFormat } from '../internal/calendarFormat.ts';
import { DesktopDayNumber } from './DesktopDayNumber.tsx';
import { DesktopMoreButton } from './DesktopMoreButton.tsx';
import { DesktopPlantName } from './DesktopPlantName.tsx';
import { DesktopWateredName } from './DesktopWateredName.tsx';

export interface DesktopDayContentProps {
  day: CalendarDay;
  format: CalendarFormat;
  onOpen: (plant: CalendarWatering) => void;
  onShowDay: (date: string) => void;
}

// The names and "+N more" are 24 px buttons, below the 44 pt rule, so a six-week month fits one
// screen and each name opens its plant in one click. Rows grow with the screen height
// (DESKTOP_CELL_CLASSES), so each band of heights has room for one more name, with its own
// "+N more". The bands follow from the row height: 28 px for the number row and the padding, then
// 24 px for each name. Tailwind only finds whole class names, so each band spells its own.
const NAME_VISIBILITY = [
  '',
  '',
  'hidden [@media(height>=58rem)]:block',
  'hidden [@media(height>=67rem)]:block',
  'hidden [@media(height>=76rem)]:block',
];

const MORE_TIERS = [
  { names: 2, visibility: 'inline-flex [@media(height>=58rem)]:hidden' },
  { names: 3, visibility: 'hidden [@media(58rem<=height<67rem)]:inline-flex' },
  { names: 4, visibility: 'hidden [@media(67rem<=height<76rem)]:inline-flex' },
  { names: 5, visibility: 'hidden [@media(height>=76rem)]:inline-flex' },
];

export const DesktopDayContent = ({ day, format, onOpen, onShowDay }: DesktopDayContentProps) => {
  const shownPlants = day.plants.slice(0, NAME_VISIBILITY.length);
  const shownWatered = day.watered.slice(0, NAME_VISIBILITY.length - shownPlants.length);
  const total = day.plants.length + day.watered.length;
  const moreTiers = MORE_TIERS.filter(({ names }) => total > names);

  return (
    <>
      <div className="flex items-center justify-between gap-1">
        <DesktopDayNumber day={day} format={format} />
        {moreTiers.map(({ names, visibility }) => (
          <DesktopMoreButton
            key={names}
            date={day.date}
            count={total - names}
            visibility={visibility}
            format={format}
            onShowDay={onShowDay}
          />
        ))}
      </div>
      <ul className="flex flex-col">
        {shownPlants.map((plant, index) => (
          <li key={plant.id} className={NAME_VISIBILITY[index]}>
            <DesktopPlantName plant={plant} onOpen={onOpen} />
          </li>
        ))}
        {shownWatered.map((plant, index) => (
          <li key={plant.id} className={NAME_VISIBILITY[shownPlants.length + index]}>
            <DesktopWateredName plant={plant} onOpen={onOpen} />
          </li>
        ))}
      </ul>
    </>
  );
};
