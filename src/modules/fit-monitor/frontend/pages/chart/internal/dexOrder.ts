import { foldText } from '#platform/shared';
import type { ChartUser } from '../../../../shared/api.ts';

export interface DexEntry {
  dexNo: number;
  user: ChartUser;
}

const DEX_NO_DIGITS = 3;

const byFoldedUsernameThenId = (first: ChartUser, second: ChartUser): number =>
  foldText(first.username).localeCompare(foldText(second.username)) || first.id - second.id;

export const dexOrder = (users: ChartUser[]): DexEntry[] =>
  users.toSorted(byFoldedUsernameThenId).map((user, index) => ({
    dexNo: index + 1,
    user,
  }));

export const formatDexNo = (dexNo: number): string => String(dexNo).padStart(DEX_NO_DIGITS, '0');
