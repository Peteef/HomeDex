import type { CalendarDay, CalendarPlant } from '../../../features/calendar/index.ts';

export const PAST_DAY_BACKGROUND = 'bg-dex-shade/10';

export const DESKTOP_FOCUS_CLASSES =
  'focus-visible:outline-dex-ink focus-visible:outline-3 focus-visible:outline-offset-2';

export const DESKTOP_NAME_CLASSES = `${DESKTOP_FOCUS_CLASSES} hover:bg-dex-surface flex min-h-7 w-full items-center gap-1 rounded-md px-1 text-left text-xs font-bold`;

export const PHONE_DAY_CLASSES =
  'focus-visible:outline-dex-ink flex min-h-11 w-full flex-col items-center justify-center gap-0.5 rounded-xl text-sm font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2';

export const DAY_ROW_CLASSES =
  'bg-dex-surface/80 hover:bg-dex-surface focus-visible:outline-dex-ink flex min-h-11 w-full items-center gap-3 rounded-2xl p-2 pr-3 text-left transition-colors focus-visible:outline-3 focus-visible:outline-offset-2';

const OVERDUE_CLASSES = 'bg-dex-red-soft text-dex-red-text';
const NEUTRAL_MARKER_CLASSES = 'bg-dex-surface text-dex-ink';

const isOverdue = ({ urgency }: CalendarPlant): boolean => urgency === 'overdue';

export const dayNumberColour = ({ inMonth, isWeekend }: CalendarDay): string => {
  if (!inMonth) {
    return 'text-dex-ink-muted';
  }

  return isWeekend ? 'text-dex-red-text' : 'text-dex-ink';
};

export const weekdayColour = ({ isWeekend }: CalendarDay): string =>
  isWeekend ? 'text-dex-red-text' : 'text-dex-ink-muted';

export const markerClasses = ({ plants }: CalendarDay): string =>
  plants.some(isOverdue) ? OVERDUE_CLASSES : NEUTRAL_MARKER_CLASSES;

export const plantNameClasses = (plant: CalendarPlant): string =>
  isOverdue(plant) ? OVERDUE_CLASSES : 'text-dex-ink';
