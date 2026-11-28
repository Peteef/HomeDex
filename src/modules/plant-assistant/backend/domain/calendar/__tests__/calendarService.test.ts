import path from 'node:path';
import { moduleTestStorage } from '#platform/backend/testing';
import { describe, expect, it } from 'vitest';
import { plantRepository } from '../../plants/index.ts';
import { wateringEventRepository } from '../../watering/index.ts';
import { CalendarError, calendarService } from '../index.ts';
import type { CalendarDay, CalendarMonth } from '../index.ts';

const MODULE_DIR = path.resolve(import.meta.dirname, '../../../..');

const FERN = {
  name: "Bulbasaur's fern",
  description: null,
  tags: [],
  summerIntervalDays: 7,
  winterIntervalDays: 30,
  lastWateredOn: '2026-05-27',
  nextWateringOn: '2026-06-03',
};

const newService = () => {
  const storage = moduleTestStorage(MODULE_DIR);

  const events = wateringEventRepository(storage);

  const water = (plantId: number, wateredOn: string): void => {
    events.insert({ plantId, wateredOn, accountId: 1, username: 'Misty' });
  };

  return {
    service: calendarService(storage, { today: () => '2026-06-03' }),
    plants: plantRepository(storage),
    water,
  };
};

const dayOf = (calendar: CalendarMonth, date: string): CalendarDay | undefined =>
  calendar.weeks.flat().find((day) => day.date === date);

const errorOf = (action: () => unknown): CalendarError => {
  try {
    action();
  } catch (error) {
    if (error instanceof CalendarError) {
      return error;
    }

    throw error;
  }

  throw new Error('Expected a CalendarError');
};

describe('calendar service', () => {
  it('should show the current month without a month given', () => {
    // When
    const calendar = newService().service.month();

    // Then
    expect(calendar.today).toBe('2026-06-03');
    expect(calendar.month).toBe('2026-06');
    expect(calendar.weeks).toHaveLength(5);
  });

  it('should mark the days of the month, today and the past', () => {
    // When
    const calendar = newService().service.month('2026-06');

    // Then
    expect(dayOf(calendar, '2026-06-02')).toEqual({
      date: '2026-06-02',
      inMonth: true,
      isToday: false,
      isPast: true,
      isWeekend: false,
      plants: [],
      watered: [],
    });

    expect(dayOf(calendar, '2026-06-03')).toMatchObject({ isToday: true, isPast: false });
    expect(dayOf(calendar, '2026-07-01')).toMatchObject({ inMonth: false, isPast: false });
  });

  it('should place each projected watering of a plant on its day', () => {
    // Given
    const { service, plants } = newService();
    const id = plants.insert(FERN);

    // When
    const calendar = service.month('2026-06');

    // Then
    expect(dayOf(calendar, '2026-06-03')?.plants).toEqual([
      { id, name: "Bulbasaur's fern", urgency: 'today', daysUntil: 0 },
    ]);

    expect(dayOf(calendar, '2026-06-10')?.plants).toEqual([
      { id, name: "Bulbasaur's fern", urgency: 'later', daysUntil: 7 },
    ]);

    expect(dayOf(calendar, '2026-06-04')?.plants).toEqual([]);
  });

  it('should leave past days empty for an overdue plant', () => {
    // Given
    const { service, plants } = newService();
    plants.insert({ ...FERN, nextWateringOn: '2026-06-01' });

    // When
    const calendar = service.month('2026-06');

    // Then
    expect(dayOf(calendar, '2026-06-01')?.plants).toEqual([]);

    expect(dayOf(calendar, '2026-06-03')?.plants).toMatchObject([
      { urgency: 'overdue', daysUntil: -2 },
    ]);
  });

  it('should order the plants of a day by urgency, then by name', () => {
    // Given
    const { service, plants } = newService();
    plants.insert({ ...FERN, name: "Oddish's ivy" });
    plants.insert({ ...FERN, name: "Zubat's moss", nextWateringOn: '2026-06-01' });
    plants.insert({ ...FERN, name: "Abra's aloe" });

    // When
    const calendar = service.month('2026-06');

    // Then
    expect(dayOf(calendar, '2026-06-03')?.plants.map(({ name }) => name)).toEqual([
      "Zubat's moss",
      "Abra's aloe",
      "Oddish's ivy",
    ]);
  });

  it('should list the plants watered on each day up to today', () => {
    // Given
    const { service, plants, water } = newService();
    const fern = plants.insert(FERN);
    const aloe = plants.insert({ ...FERN, name: "Abra's aloe", nextWateringOn: '2026-06-20' });
    water(fern, '2026-05-27');
    water(fern, '2026-06-01');
    water(aloe, '2026-06-01');
    water(aloe, '2026-06-03');

    // When
    const calendar = service.month('2026-06');

    // Then
    expect(dayOf(calendar, '2026-06-01')?.watered).toEqual([
      { id: aloe, name: "Abra's aloe" },
      { id: fern, name: "Bulbasaur's fern" },
    ]);

    expect(dayOf(calendar, '2026-06-01')?.plants).toEqual([]);
    expect(dayOf(calendar, '2026-06-02')?.watered).toEqual([]);

    expect(dayOf(calendar, '2026-06-03')).toMatchObject({
      plants: [{ id: fern, name: "Bulbasaur's fern" }],
      watered: [{ id: aloe, name: "Abra's aloe" }],
    });
  });

  it('should list the waterings of the days before the month in its first week', () => {
    // Given
    const { service, plants, water } = newService();
    const fern = plants.insert(FERN);
    water(fern, '2026-04-30');

    // When
    const calendar = service.month('2026-05');

    // Then
    expect(dayOf(calendar, '2026-04-30')?.watered).toEqual([
      { id: fern, name: "Bulbasaur's fern" },
    ]);
  });

  it('should list no waterings after today', () => {
    // Given
    const { service, plants, water } = newService();
    const fern = plants.insert(FERN);
    water(fern, '2026-06-04');

    // When
    const calendar = service.month('2026-06');

    // Then
    expect(dayOf(calendar, '2026-06-04')?.watered).toEqual([]);
  });

  it('should list a plant once on a day', () => {
    // Given
    const { service, plants, water } = newService();
    const fern = plants.insert(FERN);
    water(fern, '2026-06-01');
    water(fern, '2026-06-01');

    // When
    const calendar = service.month('2026-06');

    // Then
    expect(dayOf(calendar, '2026-06-01')?.watered).toEqual([
      { id: fern, name: "Bulbasaur's fern" },
    ]);
  });

  it('should mark Saturdays and Sundays as weekend', () => {
    // When
    const calendar = newService().service.month('2026-06');

    // Then
    expect(calendar.weeks[0]?.map(({ isWeekend }) => isWeekend)).toEqual([
      false,
      false,
      false,
      false,
      false,
      true,
      true,
    ]);
  });

  it('should show a month 12 months back', () => {
    // When
    const calendar = newService().service.month('2025-06');

    // Then
    expect(calendar.month).toBe('2025-06');
  });

  it('should refuse a month 13 months back', () => {
    // Given
    const { service } = newService();

    // When
    const error = errorOf(() => service.month('2025-05'));

    // Then
    expect(error).toMatchObject({
      code: 'invalid',
      message: '2025-05 is not between 12 months back and 12 months ahead',
    });
  });

  it('should show a month 12 months ahead', () => {
    // When
    const calendar = newService().service.month('2027-06');

    // Then
    expect(calendar.month).toBe('2027-06');
  });

  it.each(['2027-07', '2026-13', 'june'])('should refuse %s', (month) => {
    // Given
    const { service } = newService();

    // When / Then
    expect(errorOf(() => service.month(month)).code).toBe('invalid');
  });
});
