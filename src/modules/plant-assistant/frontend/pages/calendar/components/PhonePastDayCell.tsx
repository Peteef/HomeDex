import type { CalendarDay } from '../../../features/calendar/index.ts';
import type { CalendarFormat } from '../internal/calendarFormat.ts';
import { dayNumberColour, PAST_DAY_BACKGROUND, PHONE_DAY_CLASSES } from '../internal/dayStyles.ts';
import { DayLabel } from './DayLabel.tsx';
import { PhoneDayMarker } from './PhoneDayMarker.tsx';

export interface PhonePastDayCellProps {
  day: CalendarDay;
  selected: boolean;
  format: CalendarFormat;
  onSelect: (date: string) => void;
}

const dayClasses = (day: CalendarDay, selected: boolean): string =>
  [
    PHONE_DAY_CLASSES,
    dayNumberColour(day),
    selected ? 'bg-dex-surface' : `${PAST_DAY_BACKGROUND} hover:bg-dex-surface/60`,
  ].join(' ');

// Only a past day with waterings has something to list under the grid, so only it is a button.
export const PhonePastDayCell = ({ day, selected, format, onSelect }: PhonePastDayCellProps) => {
  if (day.watered.length === 0) {
    return (
      <td className="p-0">
        <span
          className={`${dayNumberColour(day)} ${PAST_DAY_BACKGROUND} flex min-h-11 items-center justify-center rounded-xl text-sm`}
        >
          <span aria-hidden>{format.dayNumber(day.date)}</span>
          <DayLabel day={day} format={format} />
        </span>
      </td>
    );
  }

  const select = (): void => {
    onSelect(day.date);
  };

  return (
    <td className="p-0">
      <button
        type="button"
        aria-pressed={selected}
        onClick={select}
        className={dayClasses(day, selected)}
      >
        <span aria-hidden>{format.dayNumber(day.date)}</span>
        <PhoneDayMarker day={day} />
        <DayLabel day={day} format={format} />
      </button>
    </td>
  );
};
