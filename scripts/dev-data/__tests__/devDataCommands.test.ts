import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CurrentUser, ModuleDevData } from '#platform/backend';
import { createTestDatabase } from '../../../src/platform/backend/infrastructure/__tests__/helpers.ts';
import type { Storage } from '../../../src/platform/backend/infrastructure/storage/index.ts';
import { devDataCommands } from '../devDataCommands.ts';
import type { DevDataModule } from '../devDataCommands.ts';
import { DevDataError } from '../errors.ts';

const TODAY = '2026-11-28';
const ASH: CurrentUser = { id: 1, username: 'Ash' };
const MISTY: CurrentUser = { id: 2, username: 'Misty' };

// A notes module whose mock data is one note per account, written on today's date.
const notesDevData: ModuleDevData = {
  seed: ({ storage, today, accounts }) =>
    accounts.map(({ username }) =>
      Number(
        storage.prepare('INSERT INTO notes_items (text) VALUES (?)').run(`${username} on ${today}`)
          .lastInsertRowid,
      ),
    ),
  wipe: (storage, ids) => {
    for (const id of ids) {
      storage.prepare('DELETE FROM notes_items WHERE id = ?').run(id);
    }
  },
};

const notesModule: DevDataModule = {
  id: 'notes',
  devData: notesDevData,
  tables: ['notes_items'],
};

const plainModule: DevDataModule = {
  id: 'plain',
  devData: null,
  tables: ['plain_items'],
};

const notes = (db: Storage): string[] =>
  db
    .prepare<[], { text: string }>('SELECT text FROM notes_items ORDER BY id')
    .all()
    .map(({ text }) => text);

const countPlainItems = (db: Storage): number =>
  db.prepare<[], { count: number }>('SELECT COUNT(*) AS count FROM plain_items').get()?.count ?? 0;

describe('devDataCommands', () => {
  let db: Storage;
  let printed: () => string;

  beforeEach(() => {
    db = createTestDatabase();
    db.exec('CREATE TABLE notes_items (id INTEGER PRIMARY KEY, text TEXT NOT NULL)');
    db.exec('CREATE TABLE plain_items (id INTEGER PRIMARY KEY, text TEXT NOT NULL)');
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    printed = () => log.mock.calls.flat().join('\n');
  });

  const commands = (accounts: CurrentUser[] = [ASH, MISTY]) =>
    devDataCommands(db, { modules: [notesModule, plainModule], today: TODAY, accounts });

  describe('seed', () => {
    it("should add each module's mock data when it has some", () => {
      // When
      commands().seed();

      // Then
      expect(notes(db)).toEqual(['Ash on 2026-11-28', 'Misty on 2026-11-28']);
      expect(printed()).toBe('notes: added 2 mock records\nplain: no mock data');
    });

    it('should replace the earlier mock data when it seeds again', () => {
      // Given
      commands().seed();

      // When
      commands([MISTY]).seed();

      // Then
      expect(notes(db)).toEqual(['Misty on 2026-11-28']);
    });

    it('should keep the data that is not mock data when it seeds again', () => {
      // Given
      commands().seed();
      db.exec("INSERT INTO notes_items (text) VALUES ('Real note')");

      // When
      commands().seed();

      // Then
      expect(notes(db)).toEqual(['Real note', 'Ash on 2026-11-28', 'Misty on 2026-11-28']);
    });

    it('should throw and add nothing when there is no account', () => {
      // When / Then
      expect(() => {
        commands([]).seed();
      }).toThrow(
        new DevDataError(
          'Mock data needs an account to act as, create one with: npm run users -- create',
        ),
      );

      expect(notes(db)).toEqual([]);
    });
  });

  describe('wipe', () => {
    it('should remove only the mock data when there is other data too', () => {
      // Given
      commands().seed();
      db.exec("INSERT INTO notes_items (text) VALUES ('Real note')");

      // When
      commands().wipe();

      // Then
      expect(notes(db)).toEqual(['Real note']);
      expect(printed()).toContain('notes: removed 2 mock records\nplain: no mock data');
    });

    it('should remove nothing when it wipes a second time', () => {
      // Given
      commands().seed();
      commands().wipe();
      db.exec("INSERT INTO notes_items (text) VALUES ('Real note')");

      // When
      commands().wipe();

      // Then
      expect(notes(db)).toEqual(['Real note']);
      expect(printed()).toContain('notes: removed 0 mock records');
    });
  });

  describe('wipeAll', () => {
    it("should delete all of every module's data when some is not mock data", () => {
      // Given
      commands().seed();
      db.exec("INSERT INTO notes_items (text) VALUES ('Real note')");
      db.exec("INSERT INTO plain_items (text) VALUES ('Real item')");

      // When
      commands().wipeAll();

      // Then
      expect(notes(db)).toEqual([]);
      expect(countPlainItems(db)).toBe(0);
      expect(printed()).toContain('notes: emptied 1 table\nplain: emptied 1 table');
    });

    it('should forget the mock data ids when it deletes all data', () => {
      // Given
      const wipe = vi.spyOn(notesDevData, 'wipe');
      commands().seed();
      commands().wipeAll();

      // When
      commands().wipe();

      // Then
      expect(wipe).toHaveBeenLastCalledWith(db, []);
    });
  });
});
