import type { ShownUser } from '../../../shared/api.ts';

export interface UsersAnswer {
  users: ShownUser[];
}

export interface EntryValues {
  date: string;
  weightKg: number;
  note: string | null;
}
