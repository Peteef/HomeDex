import type { AccountSummary } from '#platform/backend';
import type { ShownUser } from '../../../shared/api.ts';
import type { EntriesService } from '../entries/index.ts';
import { userNotShown } from './errors.ts';

const SERIES_COLOUR_COUNT = 6;

export interface UsersService {
  shown(viewerId: number): ShownUser[];
  requireShown(viewerId: number, accountId: number): ShownUser;
}

export interface UsersServiceOptions {
  accounts: () => AccountSummary[];
  entries: Pick<EntriesService, 'accountIdsHavingEntries'>;
}

const colourAt = (accountIndex: number): number => (accountIndex % SERIES_COLOUR_COUNT) + 1;

export const usersService = ({ accounts, entries }: UsersServiceOptions): UsersService => {
  const shown = (viewerId: number): ShownUser[] => {
    const withEntries = new Set(entries.accountIdsHavingEntries());

    // Colours are numbered before the filter, by the place among all active accounts, so a user
    // keeps the colour when others add or delete entries.
    return accounts()
      .map(({ id, username, partnerSlot }, index) => ({
        id,
        username,
        isYou: id === viewerId,
        colour: colourAt(index),
        partnerSlot,
      }))
      .filter((user) => user.isYou || withEntries.has(user.id));
  };

  const requireShown = (viewerId: number, accountId: number): ShownUser => {
    const user = shown(viewerId).find(({ id }) => id === accountId);

    if (user === undefined) {
      throw userNotShown(accountId);
    }

    return user;
  };

  return {
    shown,
    requireShown,
  };
};
