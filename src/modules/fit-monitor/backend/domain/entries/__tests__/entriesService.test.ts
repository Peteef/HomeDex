import path from 'node:path';
import type { Storage } from '#platform/backend';
import { moduleTestStorage } from '#platform/backend/testing';
import { describe, expect, it } from 'vitest';
import { entriesService } from '../entriesService.ts';
import { EntryError } from '../errors.ts';

const MODULE_DIR = path.resolve(import.meta.dirname, '../../../..');
const TODAY = '2026-06-08';
const ALEX = 1;
const SAM = 2;

const newService = (today = TODAY) => {
  let day = today;
  const storage = moduleTestStorage(MODULE_DIR);
  const entries = entriesService(storage, { today: () => day });

  const moveTo = (next: string) => {
    day = next;
  };

  return {
    storage,
    entries,
    moveTo,
  };
};

const countRows = (storage: Storage): number =>
  storage.prepare<[], { count: number }>('SELECT COUNT(*) AS count FROM fit_monitor_entries').get()
    ?.count ?? 0;

const noteOf = (storage: Storage, id: number): string | null | undefined =>
  storage
    .prepare<[number], { note: string | null }>('SELECT note FROM fit_monitor_entries WHERE id = ?')
    .get(id)?.note;

describe('entriesService', () => {
  describe('list', () => {
    it('should list entries newest first', () => {
      // Given
      const { entries } = newService();
      entries.save(ALEX, '2026-06-01', { weightKg: 100, note: null });
      entries.save(ALEX, '2026-06-08', { weightKg: 99, note: 'Leg day' });
      entries.save(ALEX, '2026-06-04', { weightKg: 99.5, note: null });

      // When
      const listed = entries.list(ALEX);

      // Then
      expect(listed.map(({ date }) => date)).toEqual(['2026-06-08', '2026-06-04', '2026-06-01']);
      expect(listed[0]).toMatchObject({ date: '2026-06-08', weightKg: 99, note: 'Leg day' });
    });

    it('should give each entry its change against the previous one', () => {
      // Given
      const { entries } = newService();
      entries.save(ALEX, '2026-06-01', { weightKg: 129, note: null });
      entries.save(ALEX, '2026-06-04', { weightKg: 110.6, note: null });
      entries.save(ALEX, '2026-06-08', { weightKg: 111.4, note: null });

      // When
      const listed = entries.list(ALEX);

      // Then
      expect(listed).toMatchObject([
        { weightKg: 111.4, changeKg: 0.8 },
        { weightKg: 110.6, changeKg: -18.4 },
        { weightKg: 129, changeKg: null },
      ]);
    });

    it('should give the oldest entry no change', () => {
      // Given
      const { entries } = newService();
      entries.save(ALEX, '2026-06-01', { weightKg: 80, note: null });

      // When / Then
      expect(entries.list(ALEX)).toEqual([
        { date: '2026-06-01', weightKg: 80, note: null, changeKg: null },
      ]);
    });

    it("should list only the account's own entries", () => {
      // Given
      const { entries } = newService();
      entries.save(ALEX, '2026-06-01', { weightKg: 80, note: null });
      entries.save(SAM, '2026-06-02', { weightKg: 60, note: null });

      // When / Then
      expect(entries.list(SAM).map(({ date }) => date)).toEqual(['2026-06-02']);
    });

    it('should list nothing when the account has no entries', () => {
      // Given
      const { entries } = newService();

      // When / Then
      expect(entries.list(ALEX)).toEqual([]);
    });
  });

  describe('save', () => {
    it('should add an entry when the date is free', () => {
      // Given
      const { entries } = newService();

      // When
      entries.save(ALEX, '2026-06-08', { weightKg: 127.7, note: 'Leg day' });

      // Then
      expect(entries.list(ALEX)).toEqual([
        { date: '2026-06-08', weightKg: 127.7, note: 'Leg day', changeKg: null },
      ]);
    });

    it('should add an entry when the date is today', () => {
      // Given
      const { entries } = newService();

      // When
      entries.save(ALEX, TODAY, { weightKg: 80, note: null });

      // Then
      expect(entries.list(ALEX).map(({ date }) => date)).toEqual(['2026-06-08']);
    });

    it('should replace weight and note when the date has an entry', () => {
      // Given
      const { entries } = newService();
      entries.save(ALEX, '2026-06-08', { weightKg: 127.7, note: 'Leg day' });

      // When
      entries.save(ALEX, '2026-06-08', { weightKg: 126.9, note: 'Long walk' });

      // Then
      expect(entries.list(ALEX)).toEqual([
        { date: '2026-06-08', weightKg: 126.9, note: 'Long walk', changeKg: null },
      ]);
    });

    it("should keep the entry's id when it replaces it", () => {
      // Given
      const { entries } = newService();
      const id = entries.save(ALEX, '2026-06-08', { weightKg: 127.7, note: null });

      // When
      const replacedId = entries.save(ALEX, '2026-06-08', { weightKg: 126.9, note: null });

      // Then
      expect(replacedId).toBe(id);
    });

    it('should store the weight as whole tenths when the weight has one decimal', () => {
      // Given
      const { storage, entries } = newService();

      // When
      const id = entries.save(ALEX, '2026-06-08', { weightKg: 127.7, note: null });

      // Then
      expect(
        storage
          .prepare<[number], { weight_tenths: number }>(
            'SELECT weight_tenths FROM fit_monitor_entries WHERE id = ?',
          )
          .get(id),
      ).toEqual({ weight_tenths: 1277 });
    });

    it('should refuse a date after today', () => {
      // Given
      const { storage, entries } = newService();

      // When / Then
      expect(() => entries.save(ALEX, '2026-06-09', { weightKg: 80, note: null })).toThrow(
        new EntryError('invalid', 'The date is after today'),
      );

      expect(countRows(storage)).toBe(0);
    });

    it('should accept a date that was after yesterday when today moves on', () => {
      // Given
      const { entries, moveTo } = newService();
      moveTo('2026-06-09');

      // When
      entries.save(ALEX, '2026-06-09', { weightKg: 80, note: null });

      // Then
      expect(entries.list(ALEX).map(({ date }) => date)).toEqual(['2026-06-09']);
    });

    it.each(['2026-02-30', '2026-6-8', '08.06.2026', '2026-06-08T00:00', ''])(
      'should refuse an invalid date when the date is %j',
      (date) => {
        // Given
        const { storage, entries } = newService();

        // When / Then
        expect(() => entries.save(ALEX, date, { weightKg: 80, note: null })).toThrow(
          new EntryError('invalid', 'The date is not a calendar date as YYYY-MM-DD'),
        );

        expect(countRows(storage)).toBe(0);
      },
    );

    it.each([19.9, 300.1, Number.NaN])(
      'should refuse a weight out of range when the weight is %d',
      (weightKg) => {
        // Given
        const { storage, entries } = newService();

        // When / Then
        expect(() => entries.save(ALEX, TODAY, { weightKg, note: null })).toThrow(
          new EntryError('invalid', 'The weight or the note is not valid'),
        );

        expect(countRows(storage)).toBe(0);
      },
    );

    it.each([20, 300])('should accept a weight at the limit when the weight is %d', (weightKg) => {
      // Given
      const { entries } = newService();

      // When
      entries.save(ALEX, TODAY, { weightKg, note: null });

      // Then
      expect(entries.list(ALEX).map((entry) => entry.weightKg)).toEqual([weightKg]);
    });

    it('should refuse two decimals', () => {
      // Given
      const { storage, entries } = newService();

      // When / Then
      expect(() => entries.save(ALEX, TODAY, { weightKg: 127.75, note: null })).toThrow(
        new EntryError('invalid', 'The weight or the note is not valid'),
      );

      expect(countRows(storage)).toBe(0);
    });

    it('should refuse a note longer than 200 characters', () => {
      // Given
      const { storage, entries } = newService();

      // When / Then
      expect(() => entries.save(ALEX, TODAY, { weightKg: 80, note: 'a'.repeat(201) })).toThrow(
        new EntryError('invalid', 'The weight or the note is not valid'),
      );

      expect(countRows(storage)).toBe(0);
    });

    it('should store an empty note as none', () => {
      // Given
      const { storage, entries } = newService();

      // When
      const id = entries.save(ALEX, TODAY, { weightKg: 80, note: '   ' });

      // Then
      expect(noteOf(storage, id)).toBeNull();
    });

    it('should store the note trimmed', () => {
      // Given
      const { storage, entries } = newService();

      // When
      const id = entries.save(ALEX, TODAY, { weightKg: 80, note: '  Leg day ' });

      // Then
      expect(noteOf(storage, id)).toBe('Leg day');
    });
  });

  describe('remove', () => {
    it('should delete the entry', () => {
      // Given
      const { entries } = newService();
      entries.save(ALEX, '2026-06-01', { weightKg: 80, note: null });
      entries.save(ALEX, '2026-06-08', { weightKg: 79, note: null });

      // When
      entries.remove(ALEX, '2026-06-01');

      // Then
      expect(entries.list(ALEX).map(({ date }) => date)).toEqual(['2026-06-08']);
    });

    it('should do nothing when the entry is already gone', () => {
      // Given
      const { entries } = newService();
      entries.save(ALEX, '2026-06-08', { weightKg: 79, note: null });
      entries.remove(ALEX, '2026-06-08');

      // When / Then
      expect(() => {
        entries.remove(ALEX, '2026-06-08');
      }).not.toThrow();

      expect(entries.list(ALEX)).toEqual([]);
    });

    it("should leave other accounts' entries alone", () => {
      // Given
      const { entries } = newService();
      entries.save(ALEX, '2026-06-08', { weightKg: 79, note: null });
      entries.save(SAM, '2026-06-08', { weightKg: 60, note: null });

      // When
      entries.remove(ALEX, '2026-06-08');

      // Then
      expect(entries.list(SAM).map(({ date }) => date)).toEqual(['2026-06-08']);
    });
  });

  describe('importRows', () => {
    it('should add, replace and leave unchanged in one go', () => {
      // Given
      const { entries } = newService();
      entries.save(ALEX, '2026-06-01', { weightKg: 100, note: 'Leg day' });
      entries.save(ALEX, '2026-06-02', { weightKg: 99.5, note: null });

      // When
      const answer = entries.importRows(ALEX, [
        { date: '2026-06-01', weightKg: 100, note: 'Leg day' },
        { date: '2026-06-02', weightKg: 99.5, note: 'Long walk' },
        { date: '2026-06-03', weightKg: 99, note: null },
      ]);

      // Then
      expect(answer).toEqual({ added: 1, replaced: 1, unchanged: 1 });

      expect(entries.list(ALEX)).toEqual([
        { date: '2026-06-03', weightKg: 99, note: null, changeKg: -0.5 },
        { date: '2026-06-02', weightKg: 99.5, note: 'Long walk', changeKg: -0.5 },
        { date: '2026-06-01', weightKg: 100, note: 'Leg day', changeKg: null },
      ]);
    });

    it('should leave an entry unchanged when only the spaces around its note differ', () => {
      // Given
      const { entries } = newService();
      entries.save(ALEX, '2026-06-01', { weightKg: 100, note: 'Leg day' });

      // When
      const answer = entries.importRows(ALEX, [
        { date: '2026-06-01', weightKg: 100, note: ' Leg day ' },
      ]);

      // Then
      expect(answer).toEqual({ added: 0, replaced: 0, unchanged: 1 });
    });

    it("should write only the account's own entries", () => {
      // Given
      const { entries } = newService();
      entries.save(SAM, '2026-06-01', { weightKg: 64.2, note: null });

      // When
      const answer = entries.importRows(ALEX, [{ date: '2026-06-01', weightKg: 100, note: null }]);

      // Then
      expect(answer).toEqual({ added: 1, replaced: 0, unchanged: 0 });
      expect(entries.list(SAM).map(({ weightKg }) => weightKg)).toEqual([64.2]);
    });

    it('should refuse the whole import when a row is invalid', () => {
      // Given
      const { storage, entries } = newService();

      // When / Then
      expect(() =>
        entries.importRows(ALEX, [
          { date: '2026-06-01', weightKg: 100, note: null },
          { date: '2026-06-02', weightKg: 300.1, note: null },
        ]),
      ).toThrow(new EntryError('invalid', 'The weight or the note is not valid'));

      expect(countRows(storage)).toBe(0);
    });

    it('should refuse the whole import when a date is after today', () => {
      // Given
      const { storage, entries } = newService();

      // When / Then
      expect(() =>
        entries.importRows(ALEX, [
          { date: '2026-06-01', weightKg: 100, note: null },
          { date: '2026-06-09', weightKg: 100, note: null },
        ]),
      ).toThrow(new EntryError('invalid', 'The date is after today'));

      expect(countRows(storage)).toBe(0);
    });

    it('should refuse a repeated date', () => {
      // Given
      const { storage, entries } = newService();

      // When / Then
      expect(() =>
        entries.importRows(ALEX, [
          { date: '2026-06-01', weightKg: 100, note: null },
          { date: '2026-06-01', weightKg: 99, note: null },
        ]),
      ).toThrow(new EntryError('invalid', 'The import repeats a date'));

      expect(countRows(storage)).toBe(0);
    });

    it('should refuse more than 5000 rows', () => {
      // Given
      const { storage, entries } = newService();
      const row = { date: TODAY, weightKg: 80, note: null };
      const rows = Array.from({ length: 5001 }, () => row);

      // When / Then
      expect(() => entries.importRows(ALEX, rows)).toThrow(
        new EntryError('invalid', 'The import has more than 5000 rows'),
      );

      expect(countRows(storage)).toBe(0);
    });

    it('should roll back when a write fails', () => {
      // Given
      const { storage, entries } = newService();

      storage.exec(
        `CREATE TRIGGER fail_on_june_second BEFORE INSERT ON fit_monitor_entries
         WHEN NEW.entry_on = '2026-06-02' BEGIN SELECT RAISE(ABORT, 'Write failed'); END`,
      );

      // When / Then
      expect(() =>
        entries.importRows(ALEX, [
          { date: '2026-06-01', weightKg: 100, note: null },
          { date: '2026-06-02', weightKg: 99, note: null },
        ]),
      ).toThrow('Write failed');

      expect(countRows(storage)).toBe(0);
    });
  });

  describe('status', () => {
    it('should not be due when there are no entries', () => {
      // Given
      const { entries } = newService();

      // When / Then
      expect(entries.status(ALEX)).toEqual({
        lastEntryOn: null,
        daysSinceLastEntry: null,
        reminderDue: false,
      });
    });

    it('should not be due when the last entry is 6 days old', () => {
      // Given
      const { entries } = newService();
      entries.save(ALEX, '2026-05-20', { weightKg: 80, note: null });
      entries.save(ALEX, '2026-06-02', { weightKg: 80, note: null });

      // When / Then
      expect(entries.status(ALEX)).toEqual({
        lastEntryOn: '2026-06-02',
        daysSinceLastEntry: 6,
        reminderDue: false,
      });
    });

    it('should be due when the last entry is 7 days old', () => {
      // Given
      const { entries } = newService();
      entries.save(ALEX, '2026-06-01', { weightKg: 80, note: null });

      // When / Then
      expect(entries.status(ALEX)).toEqual({
        lastEntryOn: '2026-06-01',
        daysSinceLastEntry: 7,
        reminderDue: true,
      });
    });

    it('should count days across a month end', () => {
      // Given
      const { entries } = newService('2026-03-02');
      entries.save(ALEX, '2026-02-27', { weightKg: 80, note: null });

      // When / Then
      expect(entries.status(ALEX)).toMatchObject({ daysSinceLastEntry: 3 });
    });

    it('should count no days when the last entry is after today', () => {
      // Given
      const { entries, moveTo } = newService();
      entries.save(ALEX, '2026-06-08', { weightKg: 80, note: null });
      moveTo('2026-06-01');

      // When / Then
      expect(entries.status(ALEX)).toEqual({
        lastEntryOn: '2026-06-08',
        daysSinceLastEntry: 0,
        reminderDue: false,
      });
    });

    it('should not be due when only another account has an old entry', () => {
      // Given
      const { entries } = newService();
      entries.save(SAM, '2026-05-01', { weightKg: 60, note: null });
      entries.save(ALEX, TODAY, { weightKg: 80, note: null });

      // When / Then
      expect(entries.status(ALEX)).toEqual({
        lastEntryOn: '2026-06-08',
        daysSinceLastEntry: 0,
        reminderDue: false,
      });
    });
  });

  describe('accountIdsHavingEntries', () => {
    it('should list the accounts that have entries', () => {
      // Given
      const { entries } = newService();
      entries.save(SAM, '2026-06-01', { weightKg: 60, note: null });
      entries.save(ALEX, '2026-06-01', { weightKg: 80, note: null });
      entries.save(SAM, '2026-06-02', { weightKg: 60, note: null });

      // When / Then
      expect(entries.accountIdsHavingEntries()).toEqual([ALEX, SAM]);
    });

    it('should leave out an account whose last entry was removed', () => {
      // Given
      const { entries } = newService();
      entries.save(ALEX, '2026-06-01', { weightKg: 80, note: null });
      entries.remove(ALEX, '2026-06-01');

      // When / Then
      expect(entries.accountIdsHavingEntries()).toEqual([]);
    });
  });

  describe('storedOf', () => {
    it("should list the accounts' entries oldest first in tenths", () => {
      // Given
      const { entries } = newService();
      entries.save(SAM, '2026-06-02', { weightKg: 64.2, note: 'Leg day' });
      entries.save(ALEX, '2026-06-01', { weightKg: 127.7, note: null });
      entries.save(ALEX, '2026-06-03', { weightKg: 127.1, note: null });

      // When
      const stored = entries.storedOf([ALEX, SAM]);

      // Then
      expect(stored).toEqual([
        { accountId: ALEX, entryOn: '2026-06-01', weightTenths: 1277, note: null },
        { accountId: SAM, entryOn: '2026-06-02', weightTenths: 642, note: 'Leg day' },
        { accountId: ALEX, entryOn: '2026-06-03', weightTenths: 1271, note: null },
      ]);
    });

    it('should leave out the accounts that are not given', () => {
      // Given
      const { entries } = newService();
      entries.save(ALEX, '2026-06-01', { weightKg: 80, note: null });
      entries.save(SAM, '2026-06-02', { weightKg: 60, note: null });

      // When / Then
      expect(entries.storedOf([SAM]).map(({ accountId }) => accountId)).toEqual([SAM]);
    });
  });
});
