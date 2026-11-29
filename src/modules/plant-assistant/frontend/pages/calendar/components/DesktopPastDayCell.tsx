import type { CalendarDay, CalendarWatering } from '../../../features/calendar/index.ts';
import type { CalendarFormat } from '../internal/calendarFormat.ts';
import { PAST_DAY_BACKGROUND } from '../internal/dayStyles.ts';
import { DesktopDayNames } from './DesktopDayNames.tsx';
import { DesktopDayNumber } from './DesktopDayNumber.tsx';

export interface DesktopPastDayCellProps {
  day: CalendarDay;
  format: CalendarFormat;
  onOpen: (plant: CalendarWatering) => void;
  onShowDay: (date: string) => void;
}

export const DesktopPastDayCell = ({ day, format, onOpen, onShowDay }: DesktopPastDayCellProps) => (
  <td className={`border-dex-line h-32 border p-1 align-top ${PAST_DAY_BACKGROUND}`}>
    <DesktopDayNumber day={day} format={format} />
    <DesktopDayNames day={day} format={format} onOpen={onOpen} onShowDay={onShowDay} />
  </td>
);
