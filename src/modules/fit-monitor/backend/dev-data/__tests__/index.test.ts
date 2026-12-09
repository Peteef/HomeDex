import path from 'node:path';
import type { Storage } from '#platform/backend';
import { moduleTestStorage } from '#platform/backend/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { entriesService } from '../../domain/entries/index.ts';
import { devData } from '../index.ts';

const MODULE_DIR = path.resolve(import.meta.dirname, '../../..');
const TODAY = '2026-12-10';
const ALEX = { id: 1, username: 'Alex' };
const SAM = { id: 2, username: 'Sam' };
const ROBIN = { id: 3, username: 'Robin' };
const KIM = { id: 4, username: 'Kim' };

const serviceOn = (storage: Storage) => entriesService(storage, { today: () => TODAY });

const datesOf = (storage: Storage, accountId: number): string[] =>
  serviceOn(storage)
    .list(accountId)
    .map(({ date }) => date);

const entryOn = (storage: Storage, accountId: number, date: string) =>
  serviceOn(storage)
    .list(accountId)
    .find((entry) => entry.date === date);

const countRows = (storage: Storage): number =>
  storage.prepare<[], { count: number }>('SELECT COUNT(*) AS count FROM fit_monitor_entries').get()
    ?.count ?? 0;

const hasAtMostOneDecimal = (weightKg: number): boolean =>
  Math.round(weightKg * 10) / 10 === weightKg;

describe('devData', () => {
  let storage: Storage;

  beforeEach(() => {
    storage = moduleTestStorage(MODULE_DIR);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('seed', () => {
    it('should give every account entries, taking the patterns in turn by account id', () => {
      // When
      const ids = devData.seed({ storage, today: TODAY, accounts: [ALEX, KIM, ROBIN, SAM] });

      // Then
      const entries = serviceOn(storage);
      expect(ids).toHaveLength(816);
      expect(entries.list(ALEX.id)).toHaveLength(365);
      expect(entries.list(SAM.id)).toHaveLength(26);
      expect(entries.list(ROBIN.id)).toHaveLength(60);
      expect(entries.list(KIM.id)).toHaveLength(365);
    });

    it('should give the first pattern daily dates for a year that ends 8 days before today', () => {
      // When
      devData.seed({ storage, today: TODAY, accounts: [ALEX] });

      // Then
      const dates = datesOf(storage, ALEX.id);
      expect(dates.slice(0, 2)).toEqual(['2026-12-02', '2026-12-01']);
      expect(dates.at(-1)).toBe('2025-12-03');
    });

    it('should give the second pattern weekly dates for 26 weeks up to today', () => {
      // When
      devData.seed({ storage, today: TODAY, accounts: [ALEX, SAM] });

      // Then
      const dates = datesOf(storage, SAM.id);
      expect(dates.slice(0, 3)).toEqual(['2026-12-10', '2026-12-03', '2026-11-26']);
      expect(dates.at(-1)).toBe('2026-06-18');
    });

    it('should give the third pattern daily dates for 60 days up to yesterday', () => {
      // When
      devData.seed({ storage, today: TODAY, accounts: [ALEX, SAM, ROBIN] });

      // Then
      const dates = datesOf(storage, ROBIN.id);
      expect(dates.slice(0, 2)).toEqual(['2026-12-09', '2026-12-08']);
      expect(dates.at(-1)).toBe('2026-10-11');
    });

    it('should leave the first account due for a reminder', () => {
      // When
      devData.seed({ storage, today: TODAY, accounts: [ALEX, SAM, ROBIN] });

      // Then
      const entries = serviceOn(storage);

      expect(entries.status(ALEX.id)).toEqual({
        lastEntryOn: '2026-12-02',
        daysSinceLastEntry: 8,
        reminderDue: true,
      });

      expect(entries.status(SAM.id)).toMatchObject({ reminderDue: false });
      expect(entries.status(ROBIN.id)).toMatchObject({ reminderDue: false });
    });

    it('should give weights with one decimal near a start between 60 and 100 kg', () => {
      // When
      devData.seed({ storage, today: TODAY, accounts: [ALEX, SAM, ROBIN] });

      // Then
      const weights = [ALEX, SAM, ROBIN].flatMap(({ id }) =>
        serviceOn(storage)
          .list(id)
          .map(({ weightKg }) => weightKg),
      );

      expect(weights).toHaveLength(451);
      expect(weights.every(hasAtMostOneDecimal)).toBe(true);
      expect(Math.min(...weights)).toBeGreaterThanOrEqual(52.2);
      expect(Math.max(...weights)).toBeLessThanOrEqual(104.1);
    });

    it('should add the first note to every entry when every random draw is 0', () => {
      // Given
      vi.spyOn(Math, 'random').mockReturnValue(0);

      // When
      devData.seed({ storage, today: TODAY, accounts: [ALEX] });

      // Then
      const entries = serviceOn(storage).list(ALEX.id);
      expect(entries.at(-1)).toMatchObject({ date: '2025-12-03', weightKg: 59.5, note: 'Leg day' });
      expect(entries.every(({ note }) => note === 'Leg day')).toBe(true);
    });

    it('should add no notes when every random draw is one in ten', () => {
      // Given
      vi.spyOn(Math, 'random').mockReturnValue(0.1);

      // When
      devData.seed({ storage, today: TODAY, accounts: [ALEX] });

      // Then
      expect(
        serviceOn(storage)
          .list(ALEX.id)
          .every(({ note }) => note === null),
      ).toBe(true);
    });

    it('should keep an entry the account already has on a mock date', () => {
      // Given
      serviceOn(storage).save(ALEX.id, '2026-12-02', { weightKg: 70.5, note: 'Real entry' });

      // When
      const ids = devData.seed({ storage, today: TODAY, accounts: [ALEX] });

      // Then
      expect(ids).toHaveLength(364);

      expect(entryOn(storage, ALEX.id, '2026-12-02')).toMatchObject({
        weightKg: 70.5,
        note: 'Real entry',
      });
    });
  });

  describe('wipe', () => {
    it('should wipe exactly what it seeded', () => {
      // Given
      const entries = serviceOn(storage);
      entries.save(ALEX.id, '2026-12-10', { weightKg: 71.5, note: 'Today' });
      const ids = devData.seed({ storage, today: TODAY, accounts: [ALEX, SAM] });

      // When
      devData.wipe(storage, ids);

      // Then
      expect(countRows(storage)).toBe(1);

      expect(entries.list(ALEX.id)).toEqual([
        { date: '2026-12-10', weightKg: 71.5, note: 'Today', changeKg: null },
      ]);
    });

    it('should keep an entry the account had on a mock date before seed', () => {
      // Given
      serviceOn(storage).save(ALEX.id, '2026-12-02', { weightKg: 70.5, note: 'Real entry' });
      const ids = devData.seed({ storage, today: TODAY, accounts: [ALEX] });

      // When
      devData.wipe(storage, ids);

      // Then
      expect(serviceOn(storage).list(ALEX.id)).toEqual([
        { date: '2026-12-02', weightKg: 70.5, note: 'Real entry', changeKg: null },
      ]);
    });

    it('should skip the ids that are already gone', () => {
      // Given
      const ids = devData.seed({ storage, today: TODAY, accounts: [ALEX] });
      devData.wipe(storage, ids);

      // When / Then
      expect(() => {
        devData.wipe(storage, ids);
      }).not.toThrow();

      expect(countRows(storage)).toBe(0);
    });
  });
});
