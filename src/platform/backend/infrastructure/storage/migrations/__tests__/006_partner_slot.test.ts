import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../db.ts';
import { runMigrations } from '../../migrator.ts';

const MIGRATIONS_DIR = path.resolve(import.meta.dirname, '..');
const MIGRATION = '006_partner_slot.sql';

describe('006_partner_slot', () => {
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

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'homedex-migration-006-'));
    db = openDatabase(':memory:');
    migrateUpTo(MIGRATION);

    db.exec(`
      INSERT INTO users (id, username, password_hash, created_at) VALUES (1, 'lee', 'x', 1);
      INSERT INTO users (id, username, password_hash, created_at, archived_at)
        VALUES (2, 'pat', 'x', 1, 2);
    `);
  });

  afterEach(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('should give existing users no partner', () => {
    // When
    runMigrations(db, 'platform', dir);

    // Then
    expect(db.prepare('SELECT id, partner_slot FROM users ORDER BY id').all()).toEqual([
      { id: 1, partner_slot: null },
      { id: 2, partner_slot: null },
    ]);
  });

  it('should refuse a slot below 1', () => {
    // Given
    runMigrations(db, 'platform', dir);

    // When / Then
    expect(() => db.exec('UPDATE users SET partner_slot = 0 WHERE id = 1')).toThrow(/CHECK/);
  });

  it('should accept a slot above the count', () => {
    // Given
    runMigrations(db, 'platform', dir);

    // When / Then
    expect(() => db.exec('UPDATE users SET partner_slot = 13 WHERE id = 1')).not.toThrow();
  });
});
