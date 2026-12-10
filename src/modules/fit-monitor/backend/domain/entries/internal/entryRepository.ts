import type { Storage } from '#platform/backend';

export interface NewEntry {
  accountId: number;
  entryOn: string;
  weightTenths: number;
  note: string | null;
}

export interface StoredEntry {
  id: number;
  entryOn: string;
  weightTenths: number;
  note: string | null;
}

export interface AccountEntry {
  accountId: number;
  entryOn: string;
  weightTenths: number;
  note: string | null;
}

export interface EntryRepository {
  listOf(accountId: number): StoredEntry[];
  listOfAccounts(accountIds: number[]): AccountEntry[];
  newestDateOf(accountId: number): string | null;
  accountIdsHavingEntries(): number[];
  save(entry: NewEntry): number;
  removeOn(accountId: number, entryOn: string): void;
  remove(id: number): void;
}

interface EntryRow {
  id: number;
  entry_on: string;
  weight_tenths: number;
  note: string | null;
}

interface AccountEntryRow {
  account_id: number;
  entry_on: string;
  weight_tenths: number;
  note: string | null;
}

const toEntry = (row: EntryRow): StoredEntry => ({
  id: row.id,
  entryOn: row.entry_on,
  weightTenths: row.weight_tenths,
  note: row.note,
});

const toAccountEntry = (row: AccountEntryRow): AccountEntry => ({
  accountId: row.account_id,
  entryOn: row.entry_on,
  weightTenths: row.weight_tenths,
  note: row.note,
});

export const entryRepository = (db: Storage): EntryRepository => {
  const selectOf = db.prepare<[number], EntryRow>(
    `SELECT id, entry_on, weight_tenths, note FROM fit_monitor_entries
     WHERE account_id = ? ORDER BY entry_on`,
  );

  // The ids go in as one JSON array, so one prepared statement serves any number of accounts.
  const selectOfAccounts = db.prepare<[string], AccountEntryRow>(
    `SELECT account_id, entry_on, weight_tenths, note FROM fit_monitor_entries
     WHERE account_id IN (SELECT value FROM json_each(?)) ORDER BY entry_on, account_id`,
  );

  const selectNewestDate = db.prepare<[number], { entry_on: string | null }>(
    'SELECT MAX(entry_on) AS entry_on FROM fit_monitor_entries WHERE account_id = ?',
  );

  const selectAccountIdsHavingEntries = db.prepare<[], { account_id: number }>(
    'SELECT DISTINCT account_id FROM fit_monitor_entries ORDER BY account_id',
  );

  const upsertEntry = db.prepare(
    `INSERT INTO fit_monitor_entries (account_id, entry_on, weight_tenths, note, created_at, updated_at)
     VALUES (@accountId, @entryOn, @weightTenths, @note, @now, @now)
     ON CONFLICT (account_id, entry_on) DO UPDATE SET
       weight_tenths = excluded.weight_tenths,
       note = excluded.note,
       updated_at = excluded.updated_at
     RETURNING id`,
  );

  const deleteOn = db.prepare(
    'DELETE FROM fit_monitor_entries WHERE account_id = ? AND entry_on = ?',
  );

  const deleteEntry = db.prepare('DELETE FROM fit_monitor_entries WHERE id = ?');

  const listOf = (accountId: number): StoredEntry[] => selectOf.all(accountId).map(toEntry);

  const listOfAccounts = (accountIds: number[]): AccountEntry[] =>
    selectOfAccounts.all(JSON.stringify(accountIds)).map(toAccountEntry);

  const newestDateOf = (accountId: number): string | null =>
    selectNewestDate.get(accountId)?.entry_on ?? null;

  const accountIdsHavingEntries = (): number[] =>
    selectAccountIdsHavingEntries.all().map(({ account_id }) => account_id);

  const save = (entry: NewEntry): number => {
    const { id } = upsertEntry.get({ ...entry, now: Date.now() }) as { id: number };
    return id;
  };

  const removeOn = (accountId: number, entryOn: string): void => {
    deleteOn.run(accountId, entryOn);
  };

  const remove = (id: number): void => {
    deleteEntry.run(id);
  };

  return {
    listOf,
    listOfAccounts,
    newestDateOf,
    accountIdsHavingEntries,
    save,
    removeOn,
    remove,
  };
};
