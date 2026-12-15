import type { Entry, ShownUser } from '../../../shared/api.ts';

export interface UsersAnswer {
  users: ShownUser[];
}

export type EntryValues = Omit<Entry, 'changeKg'>;
