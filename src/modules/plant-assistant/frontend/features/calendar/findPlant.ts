import type { CalendarMonth, CalendarWatering } from './types.ts';

export const findPlant = ({ weeks }: CalendarMonth, id: number): CalendarWatering | undefined =>
  weeks
    .flat()
    .flatMap((day) => [...day.plants, ...day.watered])
    .find((plant) => plant.id === id);
