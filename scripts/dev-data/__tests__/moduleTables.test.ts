import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestDatabase } from '../../../src/platform/backend/infrastructure/__tests__/helpers.ts';
import { runMigrations } from '../../../src/platform/backend/infrastructure/storage/index.ts';
import type { Storage } from '../../../src/platform/backend/infrastructure/storage/index.ts';
import { deleteRows, moduleTables } from '../moduleTables.ts';

const MIGRATIONS_DIR = path.join(import.meta.dirname, 'fixtures', 'notes', 'backend', 'migrations');

const countRows = (db: Storage, table: string): number =>
  db.prepare<[], { count: number }>(`SELECT COUNT(*) AS count FROM ${table}`).get()?.count ?? 0;

describe('moduleTables', () => {
  let db: Storage;

  beforeEach(() => {
    db = createTestDatabase();
    runMigrations(db, 'notes', MIGRATIONS_DIR);
  });

  describe('moduleTables', () => {
    it('should list the tables the migrations create when they exist', () => {
      // When / Then
      expect(moduleTables(db, MIGRATIONS_DIR)).toEqual([
        'notes_lists',
        'notes_items',
        'notes_archive',
      ]);
    });

    it('should leave a table out when it no longer exists', () => {
      // Given
      db.exec('DROP TABLE notes_archive');

      // When / Then
      expect(moduleTables(db, MIGRATIONS_DIR)).toEqual(['notes_lists', 'notes_items']);
    });

    it('should list no tables when the module has no migrations', () => {
      // When / Then
      expect(moduleTables(db, null)).toEqual([]);
    });
  });

  describe('deleteRows', () => {
    it('should empty the tables when rows of one refer to another, in any order', () => {
      // Given
      db.exec("INSERT INTO notes_lists (id, title) VALUES (1, 'Mock list')");
      db.exec("INSERT INTO notes_items (list_id, text) VALUES (1, 'Mock item')");

      // When
      deleteRows(db, ['notes_lists', 'notes_items']);

      // Then
      expect(countRows(db, 'notes_lists')).toBe(0);
      expect(countRows(db, 'notes_items')).toBe(0);
    });

    it('should keep the other tables when it empties the given ones', () => {
      // Given
      db.exec('INSERT INTO notes_archive (id) VALUES (1)');

      // When
      deleteRows(db, ['notes_lists']);

      // Then
      expect(countRows(db, 'notes_archive')).toBe(1);
    });

    it('should fail and delete nothing when a row outside them still refers to them', () => {
      // Given
      db.exec("INSERT INTO notes_lists (id, title) VALUES (1, 'Mock list')");
      db.exec("INSERT INTO notes_items (list_id, text) VALUES (1, 'Mock item')");

      // When / Then
      expect(() => {
        deleteRows(db, ['notes_lists']);
      }).toThrow('FOREIGN KEY constraint failed');

      expect(countRows(db, 'notes_lists')).toBe(1);
    });
  });
});
