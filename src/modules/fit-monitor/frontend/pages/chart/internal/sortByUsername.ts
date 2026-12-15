import { foldText } from '#platform/shared';
import type { ChartUser } from '../../../../shared/api.ts';

const byFoldedUsernameThenId = (first: ChartUser, second: ChartUser): number =>
  foldText(first.username).localeCompare(foldText(second.username)) || first.id - second.id;

export const sortByUsername = (users: ChartUser[]): ChartUser[] =>
  users.toSorted(byFoldedUsernameThenId);
