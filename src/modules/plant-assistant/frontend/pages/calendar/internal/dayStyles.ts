import type { CalendarDay, CalendarPlant } from '../../../features/calendar/index.ts';

export const PAST_DAY_BACKGROUND = 'bg-dex-shade/10';

export const DESKTOP_FOCUS_CLASSES =
  'focus-visible:outline-dex-ink focus-visible:outline-3 focus-visible:outline-offset-2';

// A row takes a sixth of the screen height left by the page around the grid (20.5rem: the
// header, the month bar, the weekday names and the footer), at least 4.75rem. So a six-week month
// fills one screen, and a five-week month keeps the same rows, so the header never moves.
export const DESKTOP_CELL_CLASSES =
  'border-dex-line h-[max(4.75rem,calc((100vh-20.5rem)/6))] border p-0.5 align-top';

export const DESKTOP_NAME_CLASSES = `${DESKTOP_FOCUS_CLASSES} hover:bg-dex-surface flex h-6 w-full items-center gap-1 rounded-md px-1 text-left text-xs font-bold`;

export const PHONE_DAY_CLASSES =
  'focus-visible:outline-dex-ink flex min-h-11 w-full flex-col items-center justify-center gap-0.5 text-sm font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2';

export const DAY_ROW_CLASSES =
  'bg-dex-surface/80 hover:bg-dex-surface focus-visible:outline-dex-ink flex min-h-11 w-full items-center gap-3 rounded-2xl p-2 pr-3 text-left transition-colors focus-visible:outline-3 focus-visible:outline-offset-2';

const OVERDUE_CLASSES = 'bg-dex-red-soft text-dex-red-text';
const NEUTRAL_MARKER_CLASSES = 'bg-dex-surface text-dex-ink';

const isOverdue = ({ urgency }: CalendarPlant): boolean => urgency === 'overdue';

export const dayNumberColour = ({ inMonth, isWeekend }: CalendarDay): string => {
  if (isWeekend) {
    return 'text-dex-red-text';
  }

  return inMonth ? 'text-dex-ink' : 'text-dex-ink-muted';
};

export const weekdayColour = ({ isWeekend }: CalendarDay): string =>
  isWeekend ? 'text-dex-red-text' : 'text-dex-ink-muted';

export const markerClasses = ({ plants }: CalendarDay): string =>
  plants.some(isOverdue) ? OVERDUE_CLASSES : NEUTRAL_MARKER_CLASSES;

export const plantNameClasses = (plant: CalendarPlant): string =>
  isOverdue(plant)
    ? `border-l-2 border-dex-red ${OVERDUE_CLASSES}`
    : 'border-l-2 border-dex-blue text-dex-ink';
