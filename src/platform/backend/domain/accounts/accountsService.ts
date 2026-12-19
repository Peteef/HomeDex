import type { Storage } from '../../infrastructure/storage/index.ts';
import { AccountError } from './errors.ts';
import { lazy } from './internal/lazy.ts';
import { DEFAULT_ARGON2_PARAMS, hashPassword, verifyPassword } from './internal/password.ts';
import type { Argon2Params } from './internal/password.ts';
import { toAccount } from './internal/toAccount.ts';
import { userRepository } from './internal/userRepository.ts';
import type { UserRow } from './internal/userRepository.ts';
import {
  PASSWORD_MAX_LENGTH,
  USERNAME_MAX_LENGTH,
  passwordSchema,
  usernameSchema,
  validate,
} from './internal/validation.ts';
import type { Account, AccountEdit, AvailablePartnerSlots } from './types.ts';

const DUMMY_PASSWORD = 'timing-equalizer';

interface AccountsOptions {
  // Called when an account loses access: archived, or its password changed.
  revokeSessions: (userId: number) => void;
  availablePartnerSlots: AvailablePartnerSlots;
  argon2Params?: Argon2Params;
  now?: () => number;
}

export interface AccountsService {
  create(username: string, password: string): Promise<Account>;
  list(options?: { includeArchived?: boolean }): Account[];
  edit(username: string, changes: AccountEdit): Promise<Account>;
  archive(username: string): Account;
  restore(username: string): Account;
  authenticate(username: string, password: string): Promise<Account | null>;
  availablePartnerSlots(): readonly number[];
  partnerSlotOf(accountId: number): number | null;
  choosePartner(accountId: number, slot: number | null): void;
}

// A validated edit, ready to be written.
interface AccountUpdate {
  username?: string;
  passwordHash?: string;
}

const isWithinLimits = (username: string, password: string): boolean =>
  username.length <= USERNAME_MAX_LENGTH && password.length <= PASSWORD_MAX_LENGTH;

export const accountsService = (
  db: Storage,
  {
    revokeSessions,
    availablePartnerSlots,
    argon2Params = DEFAULT_ARGON2_PARAMS,
    now = Date.now,
  }: AccountsOptions,
): AccountsService => {
  const users = userRepository(db);
  const dummyHash = lazy(() => hashPassword(DUMMY_PASSWORD, argon2Params));

  const accountOf = (row: UserRow): Account => toAccount(row, availablePartnerSlots());

  const requireUser = (username: string): UserRow => {
    const user = users.findByUsername(username);

    if (!user) {
      throw new AccountError('not_found', `No user named "${username}"`);
    }

    return user;
  };

  const requireUserById = (id: number): UserRow => {
    const user = users.findById(id);

    if (!user) {
      throw new AccountError('not_found', `No user with id ${String(id)}`);
    }

    return user;
  };

  const requireActiveUserById = (id: number): UserRow => {
    const user = requireUserById(id);

    if (user.archived_at !== null) {
      throw new AccountError('archived', `User with id ${String(id)} is archived`);
    }

    return user;
  };

  const requireActiveUser = (username: string): UserRow => {
    const user = requireUser(username);

    if (user.archived_at !== null) {
      throw new AccountError('archived', `User "${user.username}" is archived`);
    }

    return user;
  };

  const hashValidPassword = async (password: string): Promise<string> =>
    hashPassword(validate(passwordSchema, password), argon2Params);

  const prepareUpdate = async (changes: AccountEdit): Promise<AccountUpdate> => ({
    ...(changes.username !== undefined && {
      username: validate(usernameSchema, changes.username),
    }),
    ...(changes.password !== undefined && {
      passwordHash: await hashValidPassword(changes.password),
    }),
  });

  const applyUpdate = (user: UserRow, update: AccountUpdate): void => {
    db.transaction(() => {
      if (update.username !== undefined) {
        users.updateUsername(user.id, update.username);
      }

      if (update.passwordHash !== undefined) {
        users.updatePasswordHash(user.id, update.passwordHash);
        revokeSessions(user.id);
      }
    })();
  };

  const create = async (username: string, password: string): Promise<Account> => {
    const validUsername = validate(usernameSchema, username);
    const passwordHash = await hashValidPassword(password);
    return accountOf(users.insert(validUsername, passwordHash, now()));
  };

  const list = ({ includeArchived = false }: { includeArchived?: boolean } = {}): Account[] => {
    const availableSlots = availablePartnerSlots();
    return users.list(includeArchived).map((row) => toAccount(row, availableSlots));
  };

  const edit = async (username: string, changes: AccountEdit): Promise<Account> => {
    const user = requireActiveUser(username);
    const update = await prepareUpdate(changes);
    applyUpdate(user, update);
    return accountOf(requireUser(update.username ?? user.username));
  };

  const archive = (username: string): Account => {
    const user = requireUser(username);

    if (user.archived_at !== null) {
      return accountOf(user);
    }

    db.transaction(() => {
      users.setArchivedAt(user.id, now());
      revokeSessions(user.id);
    })();

    return accountOf(requireUser(user.username));
  };

  const restore = (username: string): Account => {
    const user = requireUser(username);
    users.setArchivedAt(user.id, null);
    return accountOf(requireUser(user.username));
  };

  const authenticate = async (username: string, password: string): Promise<Account | null> => {
    if (!isWithinLimits(username, password)) {
      return null;
    }

    const user = users.findByUsername(username);
    // An unknown user still costs one hash check, so timing does not reveal which names exist.
    const valid = await verifyPassword(password, user?.password_hash ?? (await dummyHash()));
    return user && valid && user.archived_at === null ? accountOf(user) : null;
  };

  const partnerSlotOf = (accountId: number): number | null =>
    accountOf(requireUserById(accountId)).partnerSlot;

  const choosePartner = (accountId: number, slot: number | null): void => {
    if (slot !== null && !availablePartnerSlots().includes(slot)) {
      throw new AccountError('invalid', `There is no partner ${String(slot)}`);
    }

    const user = requireActiveUserById(accountId);
    users.setPartnerSlot(user.id, slot);
  };

  return {
    create,
    list,
    edit,
    archive,
    restore,
    authenticate,
    availablePartnerSlots,
    partnerSlotOf,
    choosePartner,
  };
};
