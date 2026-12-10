import { del, getJson, put } from '#platform/frontend';
import type { EntriesAnswer } from '../../../../shared/api.ts';
import type { EntryValues, UsersAnswer } from '../types.ts';

const MODULE_PATH = '/m/fit-monitor';
const ENTRIES_PATH = `${MODULE_PATH}/entries`;
const USERS_PATH = `${MODULE_PATH}/users`;

const entryPath = (date: string): string => `${ENTRIES_PATH}/${date}`;

const entriesOfPath = (accountId: number | null): string =>
  accountId === null ? ENTRIES_PATH : `${ENTRIES_PATH}?account=${String(accountId)}`;

export const fetchEntries = (accountId: number | null): Promise<EntriesAnswer> =>
  getJson<EntriesAnswer>(entriesOfPath(accountId));

export const fetchUsers = (): Promise<UsersAnswer> => getJson<UsersAnswer>(USERS_PATH);

export const saveEntry = ({ date, weightKg, note }: EntryValues): Promise<void> =>
  put(entryPath(date), { weightKg, note });

export const deleteEntry = (date: string): Promise<void> => del(entryPath(date));
