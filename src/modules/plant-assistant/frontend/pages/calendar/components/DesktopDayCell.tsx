import type { CalendarDay, CalendarWatering } from '../../../features/calendar/index.ts';
import type { CalendarFormat } from '../internal/calendarFormat.ts';
import { DESKTOP_CELL_CLASSES } from '../internal/dayStyles.ts';
import { DesktopDayContent } from './DesktopDayContent.tsx';

export interface DesktopDayCellProps {
  day: CalendarDay;
  format: CalendarFormat;
  onOpen: (plant: CalendarWatering) => void;
  onShowDay: (date: string) => void;
}

export const DesktopDayCell = ({ day, format, onOpen, onShowDay }: DesktopDayCellProps) => (
  <td className={DESKTOP_CELL_CLASSES}>
    <DesktopDayContent day={day} format={format} onOpen={onOpen} onShowDay={onShowDay} />
  </td>
);
