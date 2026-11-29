import type { CalendarDay } from '../../../features/calendar/index.ts';
import type { CalendarFormat } from '../internal/calendarFormat.ts';
import { weekdayColour } from '../internal/dayStyles.ts';

export interface WeekdayRowProps {
  week: CalendarDay[];
  format: CalendarFormat;
}

export const WeekdayRow = ({ week, format }: WeekdayRowProps) => (
  <thead>
    <tr>
      {week.map((day) => (
        <th key={day.date} scope="col" className={`${weekdayColour(day)} pb-1 text-xs font-bold`}>
          <span aria-hidden>{format.weekdayShort(day.date)}</span>
          <span className="sr-only">{format.weekdayLong(day.date)}</span>
        </th>
      ))}
    </tr>
  </thead>
);
