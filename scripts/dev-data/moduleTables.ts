import fs from 'node:fs';
import path from 'node:path';
import type { Storage } from '../../src/platform/backend/infrastructure/storage/index.ts';

const MIGRATION_EXTENSION = '.sql';
const CREATE_TABLE = /create\s+table\s+(?:if\s+not\s+exists\s+)?["`[]?(\w+)/gi;

const tablesCreatedIn = (file: string): string[] =>
  [...fs.readFileSync(file, 'utf8').matchAll(CREATE_TABLE)].flatMap(([, table]) =>
    table === undefined ? [] : [table],
  );

const existingTables = (db: Storage): Set<string> =>
  new Set(
    db
      .prepare<[], { name: string }>("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map(({ name }) => name),
  );

// From the migrations, not the name prefix, which for "plant" would also match plant_assistant_*.
export const moduleTables = (db: Storage, migrationsDir: string | null): string[] => {
  if (migrationsDir === null) {
    return [];
  }

  const existing = existingTables(db);

  const created = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith(MIGRATION_EXTENSION))
    .sort()
    .flatMap((file) => tablesCreatedIn(path.join(migrationsDir, file)));

  return [...new Set(created)].filter((table) => existing.has(table));
};

// AUTOINCREMENT counters are kept on purpose: a module may build cache-busting URLs from ids.
export const deleteRows = (db: Storage, tables: readonly string[]): void => {
  db.transaction(() => {
    db.exec('PRAGMA defer_foreign_keys = ON');

    for (const table of tables) {
      db.exec(`DELETE FROM "${table}"`);
    }
  })();
};
