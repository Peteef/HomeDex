import type { CalendarDay } from '../../../features/calendar/index.ts';
import type { CalendarFormat } from '../internal/calendarFormat.ts';
import { dayNumberColour } from '../internal/dayStyles.ts';
import { DayLabel } from './DayLabel.tsx';

export interface DesktopDayNumberProps {
  day: CalendarDay;
  format: CalendarFormat;
}

const numberClasses = (day: CalendarDay): string =>
  [
    'flex size-11 items-center justify-center rounded-full text-base font-bold',
    dayNumberColour(day),
    day.isToday ? 'ring-dex-red ring-2 ring-inset' : '',
  ].join(' ');

export const DesktopDayNumber = ({ day, format }: DesktopDayNumberProps) => (
  <span className={numberClasses(day)}>
    <span aria-hidden>{format.dayNumber(day.date)}</span>
    <DayLabel day={day} format={format} />
  </span>
);
