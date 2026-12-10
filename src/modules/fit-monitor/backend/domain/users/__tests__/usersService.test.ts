import { describe, expect, it } from 'vitest';
import { UserError } from '../errors.ts';
import { usersService } from '../usersService.ts';

const ALEX = { id: 1, username: 'Alex' };
const SAM = { id: 2, username: 'Sam' };
const ROBIN = { id: 4, username: 'Robin' };

const accountsOf =
  (...accounts: { id: number; username: string }[]) =>
  () =>
    accounts;

const withEntriesOf = (...accountIds: number[]) => ({
  accountIdsHavingEntries: () => accountIds,
});

const manyAccounts = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    username: `User ${String(index + 1)}`,
  }));

describe('usersService', () => {
  describe('shown', () => {
    it('should list accounts with entries and the viewer', () => {
      // Given
      const users = usersService({
        accounts: accountsOf(ALEX, SAM, ROBIN),
        entries: withEntriesOf(SAM.id),
      });

      // When / Then
      expect(users.shown(ROBIN.id)).toEqual([
        { id: 2, username: 'Sam', isYou: false, colour: 2 },
        { id: 4, username: 'Robin', isYou: true, colour: 3 },
      ]);
    });

    it('should list the viewer once when the viewer has entries', () => {
      // Given
      const users = usersService({
        accounts: accountsOf(ALEX, SAM),
        entries: withEntriesOf(ALEX.id),
      });

      // When / Then
      expect(users.shown(ALEX.id)).toEqual([{ id: 1, username: 'Alex', isYou: true, colour: 1 }]);
    });

    it('should leave out an account without entries', () => {
      // Given
      const users = usersService({
        accounts: accountsOf(ALEX, SAM, ROBIN),
        entries: withEntriesOf(ROBIN.id),
      });

      // When / Then
      expect(users.shown(ALEX.id).map(({ id }) => id)).toEqual([1, 4]);
    });

    it('should leave out an archived account', () => {
      // Given
      const users = usersService({
        accounts: accountsOf(ALEX, ROBIN),
        entries: withEntriesOf(SAM.id, ROBIN.id),
      });

      // When / Then
      expect(users.shown(ALEX.id).map(({ id }) => id)).toEqual([1, 4]);
    });

    it('should give colours by account order among active accounts', () => {
      // Given
      const users = usersService({
        accounts: accountsOf(ALEX, SAM, ROBIN),
        entries: withEntriesOf(ROBIN.id),
      });

      // When / Then
      expect(users.shown(SAM.id)).toMatchObject([
        { id: 2, colour: 2 },
        { id: 4, colour: 3 },
      ]);
    });

    it('should repeat colours after six accounts', () => {
      // Given
      const accounts = manyAccounts(8);

      const users = usersService({
        accounts: accountsOf(...accounts),
        entries: withEntriesOf(...accounts.map(({ id }) => id)),
      });

      // When / Then
      expect(users.shown(1).map(({ colour }) => colour)).toEqual([1, 2, 3, 4, 5, 6, 1, 2]);
    });

    it('should show a new name when an account is renamed', () => {
      // Given
      let accounts = [ALEX];
      const users = usersService({ accounts: () => accounts, entries: withEntriesOf() });
      accounts = [{ id: 1, username: 'Alexis' }];

      // When / Then
      expect(users.shown(ALEX.id).map(({ username }) => username)).toEqual(['Alexis']);
    });
  });

  describe('requireShown', () => {
    it('should give the shown user', () => {
      // Given
      const users = usersService({
        accounts: accountsOf(ALEX, SAM),
        entries: withEntriesOf(SAM.id),
      });

      // When / Then
      expect(users.requireShown(ALEX.id, SAM.id)).toEqual({
        id: 2,
        username: 'Sam',
        isYou: false,
        colour: 2,
      });
    });

    it('should give the viewer when the viewer has no entries', () => {
      // Given
      const users = usersService({ accounts: accountsOf(ALEX), entries: withEntriesOf() });

      // When / Then
      expect(users.requireShown(ALEX.id, ALEX.id)).toEqual({
        id: 1,
        username: 'Alex',
        isYou: true,
        colour: 1,
      });
    });

    it('should refuse an archived account', () => {
      // Given
      const users = usersService({
        accounts: accountsOf(ALEX),
        entries: withEntriesOf(SAM.id),
      });

      // When / Then
      expect(() => users.requireShown(ALEX.id, SAM.id)).toThrow(
        new UserError('not_found', 'No shown user with id 2'),
      );
    });

    it('should refuse an account without entries that is not the viewer', () => {
      // Given
      const users = usersService({ accounts: accountsOf(ALEX, SAM), entries: withEntriesOf() });

      // When / Then
      expect(() => users.requireShown(ALEX.id, SAM.id)).toThrow(UserError);
    });

    it('should refuse an unknown account', () => {
      // Given
      const users = usersService({ accounts: accountsOf(ALEX), entries: withEntriesOf() });

      // When / Then
      expect(() => users.requireShown(ALEX.id, 99)).toThrow(UserError);
    });
  });
});
