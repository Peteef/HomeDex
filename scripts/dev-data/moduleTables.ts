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

// A module's tables are the ones its own migrations create, rather than the ones its prefix
// matches: "plant" would otherwise also match the tables of "plant-assistant". A table a later
// migration dropped is left out.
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

// Deletes every row and keeps the tables. Foreign keys are checked only at the commit, once
// every table is empty, so the order does not matter. AUTOINCREMENT counters stay, so an id is
// never given twice (a module may build cache-busting URLs from ids).
export const deleteRows = (db: Storage, tables: readonly string[]): void => {
  db.transaction(() => {
    db.exec('PRAGMA defer_foreign_keys = ON');

    for (const table of tables) {
      db.exec(`DELETE FROM "${table}"`);
    }
  })();
};
