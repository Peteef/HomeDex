import path from 'node:path';
import type { Storage } from '#platform/backend';
import { moduleTestStorage } from '#platform/backend/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { entryRepository } from '../entryRepository.ts';

const MODULE_DIR = path.resolve(import.meta.dirname, '../../../../..');

interface TimesRow {
  created_at: number;
  updated_at: number;
}

const newRepository = () => {
  const storage = moduleTestStorage(MODULE_DIR);
  return {
    storage,
    entries: entryRepository(storage),
  };
};

const entryOf = (
  accountId: number,
  entryOn: string,
  weightTenths = 1277,
  note: string | null = null,
) => ({
  accountId,
  entryOn,
  weightTenths,
  note,
});

const timesOf = (storage: Storage, id: number): TimesRow | undefined =>
  storage
    .prepare<[number], TimesRow>(
      'SELECT created_at, updated_at FROM fit_monitor_entries WHERE id = ?',
    )
    .get(id);

describe('entry repository', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('save and listOf', () => {
    it('should store the weight in tenths and read it back', () => {
      // Given
      const { entries } = newRepository();

      // When
      const id = entries.save(entryOf(1, '2026-06-08', 1277, 'Leg day'));

      // Then
      expect(entries.listOf(1)).toEqual([
        { id, entryOn: '2026-06-08', weightTenths: 1277, note: 'Leg day' },
      ]);
    });

    it("should list only the account's entries, oldest first", () => {
      // Given
      const { entries } = newRepository();
      entries.save(entryOf(1, '2026-06-08', 1270));
      entries.save(entryOf(2, '2026-06-07', 640));
      entries.save(entryOf(1, '2026-06-01', 1290));

      // When
      const listed = entries.listOf(1);

      // Then
      expect(listed).toMatchObject([
        { entryOn: '2026-06-01', weightTenths: 1290 },
        { entryOn: '2026-06-08', weightTenths: 1270 },
      ]);
    });

    it('should replace weight and note in place and keep the id and created_at when the date has an entry', () => {
      // Given
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(1_000);
      const { storage, entries } = newRepository();
      const id = entries.save(entryOf(1, '2026-06-08', 1277, 'Leg day'));
      vi.setSystemTime(2_000);

      // When
      const replacedId = entries.save(entryOf(1, '2026-06-08', 1265, null));

      // Then
      expect(replacedId).toBe(id);

      expect(entries.listOf(1)).toEqual([
        { id, entryOn: '2026-06-08', weightTenths: 1265, note: null },
      ]);

      expect(timesOf(storage, id)).toEqual({ created_at: 1_000, updated_at: 2_000 });
    });

    it.each([199, 3001])('should refuse the weight when it is %d tenths', (weightTenths) => {
      // Given
      const { entries } = newRepository();

      // When / Then
      expect(() => entries.save(entryOf(1, '2026-06-08', weightTenths))).toThrow(
        /CHECK constraint/,
      );
    });

    it.each([200, 3000])('should store the weight when it is %d tenths', (weightTenths) => {
      // Given
      const { entries } = newRepository();

      // When
      entries.save(entryOf(1, '2026-06-08', weightTenths));

      // Then
      expect(entries.listOf(1)).toMatchObject([{ weightTenths }]);
    });

    it.each([0, 201])('should refuse the note when it has %d characters', (length) => {
      // Given
      const { entries } = newRepository();

      // When / Then
      expect(() => entries.save(entryOf(1, '2026-06-08', 1277, 'a'.repeat(length)))).toThrow(
        /CHECK constraint/,
      );
    });

    it.each([1, 200])('should store the note when it has %d characters', (length) => {
      // Given
      const { entries } = newRepository();

      // When
      entries.save(entryOf(1, '2026-06-08', 1277, 'a'.repeat(length)));

      // Then
      expect(entries.listOf(1)).toMatchObject([{ note: 'a'.repeat(length) }]);
    });
  });

  describe('listOfAccounts', () => {
    it("should list the accounts' entries oldest first when they are given", () => {
      // Given
      const { entries } = newRepository();
      entries.save(entryOf(2, '2026-06-08', 640, 'Leg day'));
      entries.save(entryOf(1, '2026-06-08', 1270));
      entries.save(entryOf(3, '2026-06-02', 700));
      entries.save(entryOf(1, '2026-06-01', 1290));

      // When
      const listed = entries.listOfAccounts([1, 2]);

      // Then
      expect(listed).toEqual([
        { accountId: 1, entryOn: '2026-06-01', weightTenths: 1290, note: null },
        { accountId: 1, entryOn: '2026-06-08', weightTenths: 1270, note: null },
        { accountId: 2, entryOn: '2026-06-08', weightTenths: 640, note: 'Leg day' },
      ]);
    });

    it('should list nothing when no account is given', () => {
      // Given
      const { entries } = newRepository();
      entries.save(entryOf(1, '2026-06-08'));

      // When / Then
      expect(entries.listOfAccounts([])).toEqual([]);
    });
  });

  describe('newestDateOf', () => {
    it("should give the date of the account's newest entry", () => {
      // Given
      const { entries } = newRepository();
      entries.save(entryOf(1, '2026-06-01'));
      entries.save(entryOf(1, '2026-06-08'));
      entries.save(entryOf(2, '2026-06-09'));

      // When / Then
      expect(entries.newestDateOf(1)).toBe('2026-06-08');
    });

    it('should give null when the account has no entries', () => {
      // Given
      const { entries } = newRepository();
      entries.save(entryOf(2, '2026-06-09'));

      // When / Then
      expect(entries.newestDateOf(1)).toBeNull();
    });
  });

  describe('accountIdsHavingEntries', () => {
    it('should list each account with entries once, by id', () => {
      // Given
      const { entries } = newRepository();
      entries.save(entryOf(3, '2026-06-01'));
      entries.save(entryOf(1, '2026-06-01'));
      entries.save(entryOf(3, '2026-06-02'));

      // When / Then
      expect(entries.accountIdsHavingEntries()).toEqual([1, 3]);
    });
  });

  describe('removeOn', () => {
    it("should delete only the account's entry on that date", () => {
      // Given
      const { entries } = newRepository();
      entries.save(entryOf(1, '2026-06-01'));
      const keptId = entries.save(entryOf(1, '2026-06-08'));
      const otherId = entries.save(entryOf(2, '2026-06-01'));

      // When
      entries.removeOn(1, '2026-06-01');

      // Then
      expect(entries.listOf(1).map(({ id }) => id)).toEqual([keptId]);
      expect(entries.listOf(2).map(({ id }) => id)).toEqual([otherId]);
    });
  });

  describe('remove', () => {
    it('should delete the entry with that id', () => {
      // Given
      const { entries } = newRepository();
      const removedId = entries.save(entryOf(1, '2026-06-01'));
      const keptId = entries.save(entryOf(1, '2026-06-08'));

      // When
      entries.remove(removedId);

      // Then
      expect(entries.listOf(1).map(({ id }) => id)).toEqual([keptId]);
    });
  });
});
