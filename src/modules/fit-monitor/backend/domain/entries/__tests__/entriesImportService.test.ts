import path from 'node:path';
import type { Storage } from '#platform/backend';
import { moduleTestStorage } from '#platform/backend/testing';
import { describe, expect, it } from 'vitest';
import { entriesImportService } from '../entriesImportService.ts';
import { entriesService } from '../entriesService.ts';
import { EntryError } from '../errors.ts';

const MODULE_DIR = path.resolve(import.meta.dirname, '../../../..');
const TODAY = '2026-06-08';
const ALEX = 1;
const SAM = 2;

const newService = () => {
  const storage = moduleTestStorage(MODULE_DIR);
  const options = { today: () => TODAY };

  return {
    storage,
    entries: entriesService(storage, options),
    importer: entriesImportService(storage, options),
  };
};

const countRows = (storage: Storage): number =>
  storage.prepare<[], { count: number }>('SELECT COUNT(*) AS count FROM fit_monitor_entries').get()
    ?.count ?? 0;

describe('entriesImportService', () => {
  describe('importRows', () => {
    it('should add, replace and leave unchanged in one go', () => {
      // Given
      const { entries, importer } = newService();
      entries.save(ALEX, '2026-06-01', { weightKg: 100, note: 'Leg day' });
      entries.save(ALEX, '2026-06-02', { weightKg: 99.5, note: null });

      // When
      const answer = importer.importRows(ALEX, [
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
      const { entries, importer } = newService();
      entries.save(ALEX, '2026-06-01', { weightKg: 100, note: 'Leg day' });

      // When
      const answer = importer.importRows(ALEX, [
        { date: '2026-06-01', weightKg: 100, note: ' Leg day ' },
      ]);

      // Then
      expect(answer).toEqual({ added: 0, replaced: 0, unchanged: 1 });
    });

    it("should write only the account's own entries", () => {
      // Given
      const { entries, importer } = newService();
      entries.save(SAM, '2026-06-01', { weightKg: 64.2, note: null });

      // When
      const answer = importer.importRows(ALEX, [{ date: '2026-06-01', weightKg: 100, note: null }]);

      // Then
      expect(answer).toEqual({ added: 1, replaced: 0, unchanged: 0 });
      expect(entries.list(SAM).map(({ weightKg }) => weightKg)).toEqual([64.2]);
    });

    it('should refuse the whole import when a row is invalid', () => {
      // Given
      const { storage, importer } = newService();

      // When / Then
      expect(() =>
        importer.importRows(ALEX, [
          { date: '2026-06-01', weightKg: 100, note: null },
          { date: '2026-06-02', weightKg: 300.1, note: null },
        ]),
      ).toThrow(new EntryError('invalid', 'The weight or the note is not valid'));

      expect(countRows(storage)).toBe(0);
    });

    it('should refuse the whole import when a date is after today', () => {
      // Given
      const { storage, importer } = newService();

      // When / Then
      expect(() =>
        importer.importRows(ALEX, [
          { date: '2026-06-01', weightKg: 100, note: null },
          { date: '2026-06-09', weightKg: 100, note: null },
        ]),
      ).toThrow(new EntryError('invalid', 'The date is after today'));

      expect(countRows(storage)).toBe(0);
    });

    it('should refuse a repeated date', () => {
      // Given
      const { storage, importer } = newService();

      // When / Then
      expect(() =>
        importer.importRows(ALEX, [
          { date: '2026-06-01', weightKg: 100, note: null },
          { date: '2026-06-01', weightKg: 99, note: null },
        ]),
      ).toThrow(new EntryError('invalid', 'The import repeats a date'));

      expect(countRows(storage)).toBe(0);
    });

    it('should refuse more than 5000 rows', () => {
      // Given
      const { storage, importer } = newService();
      const row = { date: TODAY, weightKg: 80, note: null };
      const rows = Array.from({ length: 5001 }, () => row);

      // When / Then
      expect(() => importer.importRows(ALEX, rows)).toThrow(
        new EntryError('invalid', 'The import has more than 5000 rows'),
      );

      expect(countRows(storage)).toBe(0);
    });

    it('should roll back when a write fails', () => {
      // Given
      const { storage, importer } = newService();

      storage.exec(
        `CREATE TRIGGER fail_on_june_second BEFORE INSERT ON fit_monitor_entries
       WHEN NEW.entry_on = '2026-06-02' BEGIN SELECT RAISE(ABORT, 'Write failed'); END`,
      );

      // When / Then
      expect(() =>
        importer.importRows(ALEX, [
          { date: '2026-06-01', weightKg: 100, note: null },
          { date: '2026-06-02', weightKg: 99, note: null },
        ]),
      ).toThrow('Write failed');

      expect(countRows(storage)).toBe(0);
    });
  });
});
