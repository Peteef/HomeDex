import type { Urgency } from '../../components/urgency-label/UrgencyLabel.tsx';

export interface CalendarWatering {
  id: number;
  name: string;
}

export interface CalendarPlant extends CalendarWatering {
  urgency: Urgency;
  daysUntil: number;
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
