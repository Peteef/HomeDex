import type { CalendarDay } from '../../../features/calendar/index.ts';
import type { CalendarFormat } from '../internal/calendarFormat.ts';
import { dayNumberColour, PHONE_DAY_CLASSES } from '../internal/dayStyles.ts';
import { DayLabel } from './DayLabel.tsx';
import { PhoneDayMarker } from './PhoneDayMarker.tsx';

export interface PhoneDayCellProps {
  day: CalendarDay;
  selected: boolean;
  format: CalendarFormat;
  onSelect: (date: string) => void;
}

const dayClasses = (day: CalendarDay, selected: boolean): string =>
  [
    PHONE_DAY_CLASSES,
    'rounded-xl',
    dayNumberColour(day),
    selected ? 'bg-dex-surface' : 'hover:bg-dex-surface/60',
    day.isToday ? 'ring-dex-red ring-2 ring-inset' : '',
  ].join(' ');

export const PhoneDayCell = ({ day, selected, format, onSelect }: PhoneDayCellProps) => {
  const select = (): void => {
    onSelect(day.date);
  };

  const hasPlants = day.plants.length + day.watered.length > 0;

  return (
    <td className="p-0">
      <button
        type="button"
        aria-pressed={selected}
        onClick={select}
        className={dayClasses(day, selected)}
      >
        <span aria-hidden>{format.dayNumber(day.date)}</span>
        {hasPlants && <PhoneDayMarker day={day} />}
        <DayLabel day={day} format={format} />
      </button>
    </td>
  );
};
