import path from 'node:path';
import type { Storage } from '#platform/backend';
import { moduleTestStorage } from '#platform/backend/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { entriesService } from '../../domain/entries/index.ts';
import { devData } from '../index.ts';

const MODULE_DIR = path.resolve(import.meta.dirname, '../../..');
const TODAY = '2026-12-10';
const ALEX = { id: 1, username: 'Alex' };
const SAM = { id: 2, username: 'Sam' };
const ROBIN = { id: 3, username: 'Robin' };
const KIM = { id: 4, username: 'Kim' };

const serviceOn = (storage: Storage) => entriesService(storage, { today: () => TODAY });

const countRows = (storage: Storage): number =>
  storage.prepare<[], { count: number }>('SELECT COUNT(*) AS count FROM fit_monitor_entries').get()
    ?.count ?? 0;

describe('devData', () => {
  let storage: Storage;

  beforeEach(() => {
    storage = moduleTestStorage(MODULE_DIR);
  });

  describe('seed', () => {
    it('should seed entries for up to three accounts', () => {
      // When
      const ids = devData.seed({ storage, today: TODAY, accounts: [ALEX, SAM, ROBIN, KIM] });

      // Then
      const entries = serviceOn(storage);
      expect(ids).toHaveLength(451);
      expect(entries.accountIdsWithEntries()).toEqual([1, 2, 3]);
      expect(entries.list(ALEX.id)).toHaveLength(365);
      expect(entries.list(SAM.id)).toHaveLength(26);
      expect(entries.list(ROBIN.id)).toHaveLength(60);
    });

    it('should seed only the first account when it is the only one', () => {
      // When
      const ids = devData.seed({ storage, today: TODAY, accounts: [ALEX] });

      // Then
      expect(ids).toHaveLength(365);
      expect(serviceOn(storage).accountIdsWithEntries()).toEqual([1]);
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

      expect(entries.status(SAM.id)).toMatchObject({ daysSinceLastEntry: 0, reminderDue: false });
      expect(entries.status(ROBIN.id)).toMatchObject({ daysSinceLastEntry: 1, reminderDue: false });
    });

    it('should give the first account a year of daily weights from about 96 kg down to about 88 kg with a few notes', () => {
      // When
      devData.seed({ storage, today: TODAY, accounts: [ALEX] });

      // Then
      const listed = serviceOn(storage).list(ALEX.id);
      expect(listed.at(-1)).toMatchObject({ date: '2025-12-03', weightKg: 96 });
      expect(listed.at(0)).toMatchObject({ date: '2026-12-02', weightKg: 88.6 });
      expect(listed.filter(({ note }) => note !== null)).toHaveLength(37);
    });

    it('should give the second account weekly weights up to today', () => {
      // When
      devData.seed({ storage, today: TODAY, accounts: [ALEX, SAM] });

      // Then
      const dates = serviceOn(storage)
        .list(SAM.id)
        .map(({ date }) => date);

      expect(dates.slice(0, 3)).toEqual(['2026-12-10', '2026-12-03', '2026-11-26']);
      expect(dates.at(-1)).toBe('2026-06-18');
    });

    it('should give the third account daily weights for 60 days up to yesterday', () => {
      // When
      devData.seed({ storage, today: TODAY, accounts: [ALEX, SAM, ROBIN] });

      // Then
      const dates = serviceOn(storage)
        .list(ROBIN.id)
        .map(({ date }) => date);

      expect(dates.at(0)).toBe('2026-12-09');
      expect(dates.at(-1)).toBe('2026-10-11');
    });

    it('should give the same weights when it seeds again on the same day', () => {
      // Given
      const ids = devData.seed({ storage, today: TODAY, accounts: [ALEX, SAM, ROBIN] });
      const first = [ALEX, SAM, ROBIN].map(({ id }) => serviceOn(storage).list(id));
      devData.wipe(storage, ids);

      // When
      devData.seed({ storage, today: TODAY, accounts: [ALEX, SAM, ROBIN] });

      // Then
      expect([ALEX, SAM, ROBIN].map(({ id }) => serviceOn(storage).list(id))).toEqual(first);
    });
  });

  describe('wipe', () => {
    it('should wipe exactly what it seeded', () => {
      // Given
      const entries = serviceOn(storage);
      entries.save(KIM.id, '2026-12-01', { weightKg: 70.5, note: 'Real entry' });
      const ids = devData.seed({ storage, today: TODAY, accounts: [ALEX, SAM, ROBIN] });

      // When
      devData.wipe(storage, ids);

      // Then
      expect(countRows(storage)).toBe(1);

      expect(entries.list(KIM.id)).toEqual([
        { date: '2026-12-01', weightKg: 70.5, note: 'Real entry', changeKg: null },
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
