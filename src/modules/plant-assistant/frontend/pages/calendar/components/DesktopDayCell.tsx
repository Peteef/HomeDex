import type { CalendarDay, CalendarWatering } from '../../../features/calendar/index.ts';
import type { CalendarFormat } from '../internal/calendarFormat.ts';
import { DesktopDayContent } from './DesktopDayContent.tsx';

export interface DesktopDayCellProps {
  day: CalendarDay;
  format: CalendarFormat;
  onOpen: (plant: CalendarWatering) => void;
  onShowDay: (date: string) => void;
}

export const DesktopDayCell = ({ day, format, onOpen, onShowDay }: DesktopDayCellProps) => (
  <td className="border-dex-line h-19 border p-0.5 align-top">
    <DesktopDayContent day={day} format={format} onOpen={onOpen} onShowDay={onShowDay} />
  </td>
);
