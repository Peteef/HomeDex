import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTestDatabase, createTestUser, testServices } from '../../__tests__/helpers.ts';
import { currentUser } from '../../http/auth/currentUser.ts';
import { logger } from '../../logger.ts';
import { moduleContext } from '../moduleContext.ts';
import { tileBadges } from '../tileBadges.ts';

const TODAY = () => '2026-04-01';
const NO_ACCOUNTS = () => [];
const ACCOUNT_ID = 1;

describe('moduleContext', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should give the module its id, the storage, a router, currentUser and today when it is created', () => {
    // Given
    const storage = createTestDatabase();

    // When
    const ctx = moduleContext('notes', storage, TODAY, tileBadges(), NO_ACCOUNTS);

    // Then
    expect(ctx.id).toBe('notes');
    expect(ctx.storage).toBe(storage);
    expect(ctx.router).toEqual(expect.any(Function));
    expect(ctx.router.get).toEqual(expect.any(Function));
    expect(ctx.currentUser).toBe(currentUser);
    expect(ctx.today()).toBe('2026-04-01');
  });

  it('should start every log line with the module id and pass details on when the module logs', () => {
    // Given
    const info = vi.spyOn(logger, 'info').mockImplementation(() => undefined);
    const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
    const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);

    const moduleLogger = moduleContext(
      'notes',
      createTestDatabase(),
      TODAY,
      tileBadges(),
      NO_ACCOUNTS,
    ).logger;

    const details = { id: 1 };

    // When
    moduleLogger.info('started', details);
    moduleLogger.warn('slow', details);
    moduleLogger.error('failed', details);

    // Then
    expect(info).toHaveBeenCalledWith('[notes] started', details);
    expect(warn).toHaveBeenCalledWith('[notes] slow', details);
    expect(error).toHaveBeenCalledWith('[notes] failed', details);
  });

  it('should give the badge count to the tile badges under the module id when the module sets it', () => {
    // Given
    const badges = tileBadges();
    const ctx = moduleContext('notes', createTestDatabase(), TODAY, badges, NO_ACCOUNTS);

    // When
    ctx.setTileBadge(() => 3);

    // Then
    expect(badges.countOnBadge('notes', ACCOUNT_ID)).toBe(3);
    expect(badges.countOnBadge('clock', ACCOUNT_ID)).toBe(0);
  });

  it('should log a failing badge count with the module id when the tiles ask for it', () => {
    // Given
    const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
    const badges = tileBadges();
    const failure = new Error('database locked');
    const ctx = moduleContext('notes', createTestDatabase(), TODAY, badges, NO_ACCOUNTS);

    ctx.setTileBadge(() => {
      throw failure;
    });

    // When
    const count = badges.countOnBadge('notes', ACCOUNT_ID);

    // Then
    expect(count).toBe(0);
    expect(error).toHaveBeenCalledWith('[notes] The tile badge failed for account 1', failure);
  });

  describe('accounts', () => {
    it('should list the active accounts sorted by id when called', async () => {
      // Given
      const storage = createTestDatabase();
      const { accounts } = testServices(storage);
      await createTestUser(storage, 'Misty');
      await createTestUser(storage, 'Ash');
      const ctx = moduleContext('notes', storage, TODAY, tileBadges(), () => accounts.list());

      // When
      const listed = ctx.accounts();

      // Then
      expect(listed).toEqual([
        { id: 1, username: 'Misty', partnerSlot: null },
        { id: 2, username: 'Ash', partnerSlot: null },
      ]);
    });

    it('should leave out an archived account', async () => {
      // Given
      const storage = createTestDatabase();
      const { accounts } = testServices(storage);
      await createTestUser(storage, 'Misty');
      await createTestUser(storage, 'Ash');
      accounts.archive('Misty');
      const ctx = moduleContext('notes', storage, TODAY, tileBadges(), () => accounts.list());

      // When
      const listed = ctx.accounts();

      // Then
      expect(listed).toEqual([{ id: 2, username: 'Ash', partnerSlot: null }]);
    });

    it('should pass on the error when the accounts service fails', () => {
      // Given
      const failure = new Error('database locked');

      const listAccounts = () => {
        throw failure;
      };

      const ctx = moduleContext('notes', createTestDatabase(), TODAY, tileBadges(), listAccounts);

      // When / Then
      expect(() => ctx.accounts()).toThrow(failure);
    });

    it('should show the new username when an account was renamed', async () => {
      // Given
      const storage = createTestDatabase();
      const { accounts } = testServices(storage);
      await createTestUser(storage, 'Misty');
      const ctx = moduleContext('notes', storage, TODAY, tileBadges(), () => accounts.list());
      const before = ctx.accounts();

      // When
      await accounts.edit('Misty', { username: 'Brock' });

      // Then
      expect(before).toEqual([{ id: 1, username: 'Misty', partnerSlot: null }]);
      expect(ctx.accounts()).toEqual([{ id: 1, username: 'Brock', partnerSlot: null }]);
    });

    it('should give each account its partner slot while its art exists', async () => {
      // Given
      const storage = createTestDatabase();
      let partnerArt = [3, 5];
      const { accounts } = testServices(storage, () => partnerArt);
      const lee = await createTestUser(storage, 'Lee');
      const pat = await createTestUser(storage, 'Pat');
      accounts.choosePartner(lee.id, 5);
      accounts.choosePartner(pat.id, 3);
      const ctx = moduleContext('notes', storage, TODAY, tileBadges(), () => accounts.list());

      // When
      partnerArt = [3];

      // Then
      expect(ctx.accounts()).toEqual([
        { id: 1, username: 'Lee', partnerSlot: null },
        { id: 2, username: 'Pat', partnerSlot: 3 },
      ]);
    });
  });
});
