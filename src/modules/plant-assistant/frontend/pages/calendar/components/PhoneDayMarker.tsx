import type { CalendarDay } from '../../../features/calendar/index.ts';
import { markerClasses } from '../internal/dayStyles.ts';

export interface PhoneDayMarkerProps {
  day: CalendarDay;
}

// The number of plants the list under the grid shows for the day: still to water and watered.
export const PhoneDayMarker = ({ day }: PhoneDayMarkerProps) => (
  <span
    aria-hidden
    className={`ring-dex-line min-w-5 rounded-full px-1 text-xs leading-4 font-extrabold ring-1 ring-inset ${markerClasses(day)}`}
  >
    {day.plants.length + day.watered.length}
  </span>
);
