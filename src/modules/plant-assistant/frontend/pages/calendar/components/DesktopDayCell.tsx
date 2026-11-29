import type { CalendarDay, CalendarWatering } from '../../../features/calendar/index.ts';
import type { CalendarFormat } from '../internal/calendarFormat.ts';
import { DesktopDayNames } from './DesktopDayNames.tsx';
import { DesktopDayNumber } from './DesktopDayNumber.tsx';

export interface DesktopDayCellProps {
  day: CalendarDay;
  format: CalendarFormat;
  onOpen: (plant: CalendarWatering) => void;
  onShowDay: (date: string) => void;
}

export const DesktopDayCell = ({ day, format, onOpen, onShowDay }: DesktopDayCellProps) => (
  <td className="border-dex-line h-32 border p-1 align-top">
    <DesktopDayNumber day={day} format={format} />
    <DesktopDayNames day={day} format={format} onOpen={onOpen} onShowDay={onShowDay} />
  </td>
);
