import { del, getJson, put } from '#platform/frontend';
import type { EntriesAnswer } from '../../../../shared/api.ts';
import { YOU } from '../owner.ts';
import type { EntriesOwner } from '../owner.ts';
import type { EntryValues, UsersAnswer } from '../types.ts';

const MODULE_PATH = '/m/fit-monitor';
const ENTRIES_PATH = `${MODULE_PATH}/entries`;
const USERS_PATH = `${MODULE_PATH}/users`;

const entryPath = (date: string): string => `${ENTRIES_PATH}/${date}`;

const entriesPathOf = (owner: EntriesOwner): string =>
  owner === YOU ? ENTRIES_PATH : `${ENTRIES_PATH}?account=${String(owner)}`;

export const fetchEntries = (owner: EntriesOwner): Promise<EntriesAnswer> =>
  getJson<EntriesAnswer>(entriesPathOf(owner));

export const fetchUsers = (): Promise<UsersAnswer> => getJson<UsersAnswer>(USERS_PATH);

export const saveEntry = ({ date, weightKg, note }: EntryValues): Promise<void> =>
  put(entryPath(date), { weightKg, note });

export const deleteEntry = (date: string): Promise<void> => del(entryPath(date));
