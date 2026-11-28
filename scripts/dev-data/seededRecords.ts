import type { Storage } from '../../src/platform/backend/infrastructure/storage/index.ts';

// Created here rather than by a migration, because only development databases need it. It lives
// in the database, not in a file, so the ids are saved in the same transaction as the mock data
// and go wherever the database goes.
const CREATE_TABLE = `
  CREATE TABLE IF NOT EXISTS dev_data_seeded (
    module_id TEXT NOT NULL,
    record_id INTEGER NOT NULL,
    PRIMARY KEY (module_id, record_id)
  )`;

export interface SeededRecords {
  idsOf: (moduleId: string) => number[];
  replace: (moduleId: string, ids: readonly number[]) => void;
  clear: (moduleId: string) => void;
}

export const seededRecords = (db: Storage): SeededRecords => {
  db.exec(CREATE_TABLE);

  const selectIds = db.prepare<[string], { record_id: number }>(
    'SELECT record_id FROM dev_data_seeded WHERE module_id = ? ORDER BY record_id',
  );

  const insertId = db.prepare('INSERT INTO dev_data_seeded (module_id, record_id) VALUES (?, ?)');
  const deleteIds = db.prepare('DELETE FROM dev_data_seeded WHERE module_id = ?');

  const idsOf = (moduleId: string): number[] =>
    selectIds.all(moduleId).map(({ record_id }) => record_id);

  const clear = (moduleId: string): void => {
    deleteIds.run(moduleId);
  };

  const replace = (moduleId: string, ids: readonly number[]): void => {
    clear(moduleId);

    for (const id of new Set(ids)) {
      insertId.run(moduleId, id);
    }
  };

  return {
    idsOf,
    replace,
    clear,
  };
};
