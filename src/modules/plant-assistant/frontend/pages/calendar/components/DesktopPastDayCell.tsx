import type { CalendarDay, CalendarWatering } from '../../../features/calendar/index.ts';
import type { CalendarFormat } from '../internal/calendarFormat.ts';
import { DESKTOP_CELL_CLASSES, PAST_DAY_BACKGROUND } from '../internal/dayStyles.ts';
import { DesktopDayContent } from './DesktopDayContent.tsx';

export interface DesktopPastDayCellProps {
  day: CalendarDay;
  format: CalendarFormat;
  onOpen: (plant: CalendarWatering) => void;
  onShowDay: (date: string) => void;
}

export const DesktopPastDayCell = ({ day, format, onOpen, onShowDay }: DesktopPastDayCellProps) => (
  <td className={`${DESKTOP_CELL_CLASSES} ${PAST_DAY_BACKGROUND}`}>
    <DesktopDayContent day={day} format={format} onOpen={onOpen} onShowDay={onShowDay} />
  </td>
);
