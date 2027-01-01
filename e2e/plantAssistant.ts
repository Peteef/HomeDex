import type { Page, Route } from '@playwright/test';

export const PLANT_ASSISTANT_PATH = '/m/plant-assistant';

const TODAY = '2026-11-20';

export interface E2EPlant {
  id: number;
  name: string;
  description: string | null;
  tags: string[];
  photoId: number | null;
  lastWateredOn: string;
  nextWateringOn: string;
  daysUntil: number;
  urgency: 'overdue' | 'today' | 'soon' | 'later';
  summerIntervalDays: number;
  winterIntervalDays: number;
  currentSeason: 'summer' | 'winter';
}

const plant = (
  id: number,
  name: string,
  overrides: Partial<E2EPlant> & Pick<E2EPlant, 'nextWateringOn' | 'daysUntil' | 'urgency'>,
): E2EPlant => ({
  id,
  name,
  description: null,
  tags: [],
  photoId: null,
  lastWateredOn: '2026-11-10',
  summerIntervalDays: 7,
  winterIntervalDays: 14,
  currentSeason: 'winter',
  ...overrides,
});

// One plant per urgency, a long name and many tags, for the screen checks.
export const SAMPLE_PLANTS: E2EPlant[] = [
  plant(1, "Bulbasaur's fern", {
    description: 'Likes shade.\nMist the leaves on warm days.',
    tags: ['Living room', 'Shade'],
    nextWateringOn: '2026-11-17',
    daysUntil: -3,
    urgency: 'overdue',
  }),
  plant(2, "Oddish's aloe", { nextWateringOn: TODAY, daysUntil: 0, urgency: 'today' }),
  plant(3, "Cacnea's cactus", {
    nextWateringOn: '2026-11-21',
    daysUntil: 1,
    urgency: 'soon',
    summerIntervalDays: 21,
    winterIntervalDays: 45,
  }),
  plant(4, "Bellsprout's trailing pothos on the top shelf of the tall bookcase", {
    tags: ['Bookcase', 'Living room', 'Trailing', 'Low light', 'Easy care', 'Gift from Misty'],
    nextWateringOn: '2026-11-22',
    daysUntil: 2,
    urgency: 'soon',
  }),
  plant(5, "Tangela's ivy", { nextWateringOn: '2026-11-29', daysUntil: 9, urgency: 'later' }),
];

// Fixed plants for the screen checks: every project shares one server and one user, so the real
// plants would change under parallel tests. The list gets the details too; the page ignores them.
export const stubPlants = async (page: Page, plants: E2EPlant[]): Promise<void> => {
  const listPlants = (route: Route) => route.fulfill({ json: { today: TODAY, plants } });

  const getPlant = (route: Route) => {
    const id = Number(new URL(route.request().url()).pathname.split('/').at(-1));
    const found = plants.find((candidate) => candidate.id === id);

    return found === undefined
      ? route.fulfill({ status: 404, json: { error: 'Plant not found' } })
      : route.fulfill({ json: { today: TODAY, plant: found } });
  };

  await page.route('**/api/m/plant-assistant/plants', listPlants);
  await page.route('**/api/m/plant-assistant/plants/*', getPlant);
};

export const stubWatering = async (page: Page): Promise<void> => {
  const water = (route: Route) =>
    route.fulfill({
      json: {
        wateringId: 1,
        previous: { lastWateredOn: '2026-11-10', nextWateringOn: '2026-11-17' },
      },
    });

  await page.route('**/api/m/plant-assistant/plants/*/waterings', water);
};

const DAY_MS = 86_400_000;
const DAYS_IN_WEEK = 7;
const SATURDAY_INDEX = 5;
const SHOWN_MONTH = '2026-11';

// The months the stub answers, in whole weeks from Monday: November 2026 takes six weeks and
// December five.
const MONTH_GRIDS: Record<string, { start: number; days: number }> = {
  '2026-11': { start: Date.UTC(2026, 9, 26), days: 42 },
  '2026-12': { start: Date.UTC(2026, 10, 30), days: 35 },
};

const calendarPlant = (plant: E2EPlant, daysUntil: number) => ({
  id: plant.id,
  name: plant.name,
  urgency: plant.urgency,
  daysUntil,
});

// November 2026, Monday 26 October to Sunday 6 December, and December 2026, with the sample
// plants on their next watering, a busy 24 November, and each plant watered on its last watering.
export const stubCalendar = async (page: Page, plants: E2EPlant[]): Promise<void> => {
  const plantsOn = (date: string) => [
    ...plants
      .filter((plant) => (plant.daysUntil < 0 ? TODAY : plant.nextWateringOn) === date)
      .map((plant) => calendarPlant(plant, plant.daysUntil)),
    ...(date === '2026-11-24'
      ? plants.map((plant) => ({
          ...calendarPlant(plant, 4),
          id: plant.id + 100,
          urgency: 'later',
        }))
      : []),
  ];

  const wateredOn = (date: string) =>
    plants
      .filter((plant) => plant.lastWateredOn === date)
      .map(({ id, name }) => ({
        id,
        name,
      }));

  const monthOf = (month: string) => {
    const { start, days } = MONTH_GRIDS[month] ?? { start: 0, days: 0 };

    const dates = Array.from({ length: days }, (_, index) =>
      new Date(start + index * DAY_MS).toISOString().slice(0, 10),
    );

    const weeks = Array.from({ length: days / DAYS_IN_WEEK }, (_, week) =>
      dates.slice(week * DAYS_IN_WEEK, (week + 1) * DAYS_IN_WEEK).map((date, index) => ({
        date,
        inMonth: date.startsWith(month),
        isToday: date === TODAY,
        isPast: date < TODAY,
        isWeekend: index >= SATURDAY_INDEX,
        plants: plantsOn(date),
        watered: wateredOn(date),
      })),
    );

    return {
      today: TODAY,
      month,
      weeks,
    };
  };

  const answer = (route: Route) => {
    const month = new URL(route.request().url()).searchParams.get('month') ?? SHOWN_MONTH;
    return route.fulfill({ json: monthOf(month) });
  };

  await page.route('**/api/m/plant-assistant/calendar*', answer);
};
