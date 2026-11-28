import path from 'node:path';
import type { Storage } from '#platform/backend';
import { moduleTestStorage } from '#platform/backend/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { plantsService } from '../../domain/plants/index.ts';
import { devData } from '../index.ts';

const MODULE_DIR = path.resolve(import.meta.dirname, '../../..');
const WINTER_DAY = '2026-11-28';
const SUMMER_DAY = '2026-07-15';
const ASH = { id: 1, username: 'Ash' };
const MISTY = { id: 2, username: 'Misty' };

interface WateringEventRow {
  plant_id: number;
  watered_on: string;
  username: string;
}

const listPlants = (storage: Storage, today: string) =>
  plantsService(storage, { today: () => today }).list().plants;

const wateringEvents = (storage: Storage): WateringEventRow[] =>
  storage
    .prepare<[], WateringEventRow>(
      'SELECT plant_id, watered_on, username FROM plant_assistant_watering_events ORDER BY id',
    )
    .all();

const countRows = (storage: Storage, table: string): number =>
  storage.prepare<[], { count: number }>(`SELECT COUNT(*) AS count FROM ${table}`).get()?.count ??
  0;

const URGENCIES = ['overdue', 'today', 'soon', 'later'];

const countsByUrgency = (storage: Storage, today: string): number[] =>
  URGENCIES.map(
    (urgency) => listPlants(storage, today).filter((plant) => plant.urgency === urgency).length,
  );

describe('devData', () => {
  let storage: Storage;

  beforeEach(() => {
    storage = moduleTestStorage(MODULE_DIR);
  });

  describe('seed', () => {
    it('should add the mock plants and return their ids', () => {
      // When
      const ids = devData.seed({ storage, today: WINTER_DAY, accounts: [ASH] });

      // Then
      expect(listPlants(storage, WINTER_DAY).map(({ id }) => id)).toEqual(ids);
      expect(ids).toHaveLength(18);
    });

    it('should give the plants every urgency when it is winter', () => {
      // When
      devData.seed({ storage, today: WINTER_DAY, accounts: [ASH] });

      // Then
      expect(countsByUrgency(storage, WINTER_DAY)).toEqual([3, 3, 4, 8]);
    });

    it('should give the plants every urgency when it is summer', () => {
      // When
      devData.seed({ storage, today: SUMMER_DAY, accounts: [ASH] });

      // Then
      expect(countsByUrgency(storage, SUMMER_DAY)).toEqual([3, 3, 4, 8]);
    });

    it('should set the dates of a plant relative to today', () => {
      // When
      devData.seed({ storage, today: WINTER_DAY, accounts: [ASH] });

      // Then
      expect(
        listPlants(storage, WINTER_DAY).find(({ name }) => name === 'Nephrolepis exaltata'),
      ).toMatchObject({
        lastWateredOn: '2026-11-11',
        nextWateringOn: '2026-11-16',
        daysUntil: -12,
        urgency: 'overdue',
      });
    });

    it('should give half of the plants a photo', () => {
      // When
      devData.seed({ storage, today: WINTER_DAY, accounts: [ASH] });

      // Then
      expect(
        listPlants(storage, WINTER_DAY).filter(({ photoId }) => photoId !== null),
      ).toHaveLength(9);
    });

    it('should record the past waterings, taking turns between the accounts', () => {
      // When
      devData.seed({ storage, today: WINTER_DAY, accounts: [ASH, MISTY] });

      // Then
      const events = wateringEvents(storage);
      expect(events).toHaveLength(95);
      expect(events.slice(0, 3).map(({ username }) => username)).toEqual(['Ash', 'Misty', 'Ash']);
    });

    it("should end each plant's history on its last watering", () => {
      // When
      devData.seed({ storage, today: WINTER_DAY, accounts: [ASH] });

      // Then
      const events = wateringEvents(storage);

      for (const plant of listPlants(storage, WINTER_DAY)) {
        expect(events.findLast(({ plant_id }) => plant_id === plant.id)?.watered_on).toBe(
          plant.lastWateredOn,
        );
      }
    });
  });

  describe('wipe', () => {
    it('should remove the mock plants with their photos and history and keep the others', () => {
      // Given
      const ids = devData.seed({ storage, today: WINTER_DAY, accounts: [ASH] });

      const { id: realId } = plantsService(storage, { today: () => WINTER_DAY }).create({
        name: 'Real plant',
        description: null,
        tags: [],
        summerIntervalDays: 7,
        winterIntervalDays: 14,
        lastWateredOn: WINTER_DAY,
      });

      // When
      devData.wipe(storage, ids);

      // Then
      expect(listPlants(storage, WINTER_DAY).map(({ id }) => id)).toEqual([realId]);
      expect(countRows(storage, 'plant_assistant_photos')).toBe(0);
      expect(countRows(storage, 'plant_assistant_watering_events')).toBe(0);
    });

    it('should skip the ids that are already gone', () => {
      // Given
      const ids = devData.seed({ storage, today: WINTER_DAY, accounts: [ASH] });
      devData.wipe(storage, ids);

      // When / Then
      expect(() => {
        devData.wipe(storage, ids);
      }).not.toThrow();
    });
  });
});
