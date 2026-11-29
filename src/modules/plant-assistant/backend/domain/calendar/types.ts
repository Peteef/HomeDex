import type { Urgency } from '../schedule/index.ts';

export interface CalendarPlant {
  id: number;
  name: string;
  urgency: Urgency;
  daysUntil: number;
}

export interface CalendarWatering {
  id: number;
  name: string;
}

export interface CalendarDay {
  date: string;
  inMonth: boolean;
  isToday: boolean;
  isPast: boolean;
  isWeekend: boolean;
  plants: CalendarPlant[];
  watered: CalendarWatering[];
}

export interface CalendarMonth {
  today: string;
  month: string;
  weeks: CalendarDay[][];
}

export type CalendarErrorCode = 'invalid';
