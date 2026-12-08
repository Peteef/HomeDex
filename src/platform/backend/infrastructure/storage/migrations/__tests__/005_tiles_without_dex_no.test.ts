import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../db.ts';
import { runMigrations } from '../../migrator.ts';

const MIGRATIONS_DIR = path.resolve(import.meta.dirname, '..');
const MIGRATION = '005_tiles_without_dex_no.sql';

describe('005_tiles_without_dex_no', () => {
  let dir: string;
  let db: Database.Database;

  const copyMigrations = (until: (name: string) => boolean): void => {
    fs.readdirSync(MIGRATIONS_DIR)
      .filter((name) => name.endsWith('.sql') && until(name))
      .forEach((name) => {
        fs.copyFileSync(path.join(MIGRATIONS_DIR, name), path.join(dir, name));
      });
  };

  const migrateUpTo = (last: string): void => {
    copyMigrations((name) => name < last);
    runMigrations(db, 'platform', dir);
    copyMigrations((name) => name === last);
  };

  const rows = (sql: string): unknown[] => db.prepare(sql).all();

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'homedex-migration-005-'));
    db = openDatabase(':memory:');
    migrateUpTo(MIGRATION);

    db.exec(`
      INSERT INTO users (id, username, password_hash, created_at) VALUES (1, 'ash', 'x', 1);
      INSERT INTO tiles (id, dex_no, kind, icon, url, scope, owner_id, created_at, updated_at)
        VALUES (1, 1, 'link', 'star', 'https://example.com', 'personal', 1, 1, 2);
      INSERT INTO tiles (id, dex_no, kind, icon, module_id, scope, created_at, updated_at)
        VALUES (2, 2, 'module', 'clock', 'clock', 'shared', 1, 1);
      INSERT INTO tiles (id, dex_no, kind, icon, module_id, scope, created_at, updated_at)
        VALUES (3, 3, 'module', 'notes', 'notes', 'shared', 1, 1);
      DELETE FROM tiles WHERE id = 3;
      INSERT INTO tile_texts VALUES (1, 'en', 'Finances', 'Monthly budget');
      INSERT INTO tile_texts VALUES (1, 'pl', 'Finanse', NULL);
      INSERT INTO pins VALUES (1, 2, 5);
    `);
  });

  afterEach(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('should drop the dex number and keep the tiles, their texts and pins', () => {
    // When
    runMigrations(db, 'platform', dir);

    // Then
    expect(rows('SELECT * FROM tiles ORDER BY id')).toEqual([
      {
        id: 1,
        kind: 'link',
        icon: 'star',
        url: 'https://example.com',
        module_id: null,
        scope: 'personal',
        owner_id: 1,
        platforms: null,
        created_at: 1,
        updated_at: 2,
      },
      {
        id: 2,
        kind: 'module',
        icon: 'clock',
        url: null,
        module_id: 'clock',
        scope: 'shared',
        owner_id: null,
        platforms: null,
        created_at: 1,
        updated_at: 1,
      },
    ]);

    expect(rows('SELECT * FROM tile_texts ORDER BY language')).toEqual([
      { tile_id: 1, language: 'en', title: 'Finances', description: 'Monthly budget' },
      { tile_id: 1, language: 'pl', title: 'Finanse', description: null },
    ]);

    expect(rows('SELECT * FROM pins')).toEqual([{ user_id: 1, tile_id: 2, created_at: 5 }]);
  });

  it('should not give the id of a deleted tile to a new tile', () => {
    // Given
    runMigrations(db, 'platform', dir);

    // When
    const { id } = db
      .prepare(
        `INSERT INTO tiles (kind, icon, module_id, scope, created_at, updated_at)
         VALUES ('module', 'food', 'recipes', 'shared', 1, 1) RETURNING id`,
      )
      .get() as { id: number };

    // Then
    expect(id).toBe(4);
  });

  it('should delete the texts and pins of a tile when the tile is deleted', () => {
    // Given
    runMigrations(db, 'platform', dir);

    // When
    db.exec('DELETE FROM tiles');

    // Then
    expect(rows('SELECT * FROM tile_texts')).toEqual([]);
    expect(rows('SELECT * FROM pins')).toEqual([]);
  });

  it('should refuse to delete a user who still owns a tile', () => {
    // Given
    runMigrations(db, 'platform', dir);

    // When / Then
    expect(() => db.exec('DELETE FROM users')).toThrow(/FOREIGN KEY/);
  });

  it('should keep the indexes of the owner and the pinned tile', () => {
    // When
    runMigrations(db, 'platform', dir);

    // Then
    expect(rows("SELECT name FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL")).toEqual(
      expect.arrayContaining([{ name: 'tiles_owner_id' }, { name: 'pins_tile_id' }]),
    );
  });
});
