import type { Storage } from '#platform/backend';
import { plantRepository } from '../plants/index.ts';
import type { StoredPlant } from '../plants/index.ts';
import { daysBetween } from '../schedule/index.ts';
import type { Urgency } from '../schedule/index.ts';
import { wateringEventRepository } from '../watering/index.ts';
import { invalidMonth } from './errors.ts';
import { gridOf, isWeekend } from './internal/grid.ts';
import { projectWaterings } from './internal/projection.ts';
import { isYearMonth, monthOf, monthsBetween } from './internal/yearMonth.ts';
import type { CalendarMonth, CalendarPlant, CalendarWatering } from './types.ts';

const MAX_MONTHS_BACK = 12;
const MAX_MONTHS_AHEAD = 12;
const URGENCY_ORDER: Urgency[] = ['overdue', 'today', 'soon', 'later'];

interface ProjectedPlant {
  date: string;
  plant: CalendarPlant;
}

interface PastWatering {
  date: string;
  plant: CalendarWatering;
}

export interface CalendarService {
  month(yearMonth?: string): CalendarMonth;
}

export interface CalendarServiceOptions {
  today: () => string;
}

const byUrgencyThenName = (a: CalendarPlant, b: CalendarPlant): number =>
  URGENCY_ORDER.indexOf(a.urgency) - URGENCY_ORDER.indexOf(b.urgency) ||
  a.name.localeCompare(b.name);

const byName = (a: CalendarWatering, b: CalendarWatering): number => a.name.localeCompare(b.name);

const earlierOf = (date: string, other: string): string =>
  daysBetween(date, other) < 0 ? other : date;

const requireShownMonth = (yearMonth: string, currentMonth: string): void => {
  if (!isYearMonth(yearMonth)) {
    throw invalidMonth(`${yearMonth} is not a month`);
  }

  const monthsAhead = monthsBetween(currentMonth, yearMonth);

  if (monthsAhead < -MAX_MONTHS_BACK || monthsAhead > MAX_MONTHS_AHEAD) {
    throw invalidMonth(
      `${yearMonth} is not between ${String(MAX_MONTHS_BACK)} months back and ${String(MAX_MONTHS_AHEAD)} months ahead`,
    );
  }
};

export const calendarService = (
  db: Storage,
  { today }: CalendarServiceOptions,
): CalendarService => {
  const plants = plantRepository(db);
  const events = wateringEventRepository(db);

  const projectedPlants = (
    storedPlants: StoredPlant[],
    day: string,
    lastDay: string,
  ): ProjectedPlant[] =>
    storedPlants.flatMap((plant) =>
      projectWaterings(plant, day, lastDay).map(({ date, urgency, daysUntil }) => ({
        date,
        plant: { id: plant.id, name: plant.name, urgency, daysUntil },
      })),
    );

  const wateredPlants = (
    storedPlants: StoredPlant[],
    firstDay: string,
    lastDay: string,
  ): PastWatering[] =>
    events.wateredBetween(firstDay, lastDay).flatMap(({ plantId, wateredOn }) =>
      storedPlants
        .filter((plant) => plant.id === plantId)
        .map(({ id, name }) => ({
          date: wateredOn,
          plant: { id, name },
        })),
    );

  const month = (yearMonth?: string): CalendarMonth => {
    const day = today();
    const shownMonth = yearMonth ?? monthOf(day);
    requireShownMonth(shownMonth, monthOf(day));

    const grid = gridOf(shownMonth);
    const firstDay = grid.at(0)?.at(0) ?? day;
    const lastDay = grid.at(-1)?.at(-1) ?? day;
    const storedPlants = plants.list();
    const projected = projectedPlants(storedPlants, day, lastDay);
    const watered = wateredPlants(storedPlants, firstDay, earlierOf(day, lastDay));

    return {
      today: day,
      month: shownMonth,
      weeks: grid.map((week) =>
        week.map((date) => ({
          date,
          inMonth: monthOf(date) === shownMonth,
          isToday: date === day,
          isPast: daysBetween(day, date) < 0,
          isWeekend: isWeekend(date),
          plants: projected
            .filter((watering) => watering.date === date)
            .map(({ plant }) => plant)
            .toSorted(byUrgencyThenName),
          watered: watered
            .filter((watering) => watering.date === date)
            .map(({ plant }) => plant)
            .toSorted(byName),
        })),
      ),
    };
  };

  return { month };
};
