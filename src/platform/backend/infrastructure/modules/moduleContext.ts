import { Router } from 'express';
import type { Account } from '../../domain/accounts/index.ts';
import type { CurrentUser } from '../../domain/auth/index.ts';
import { currentUser } from '../http/auth/currentUser.ts';
import { logger } from '../logger.ts';
import type { Logger } from '../logger.ts';
import type { Storage } from '../storage/index.ts';
import type { TileBadgeCount, TileBadges } from './tileBadges.ts';
import type { ModuleContext } from './types.ts';

const moduleLogger = (id: string): Logger => {
  const prefix = `[${id}]`;

  const info = (message: string, ...details: unknown[]): void => {
    logger.info(`${prefix} ${message}`, ...details);
  };

  const warn = (message: string, ...details: unknown[]): void => {
    logger.warn(`${prefix} ${message}`, ...details);
  };

  const error = (message: string, ...details: unknown[]): void => {
    logger.error(`${prefix} ${message}`, ...details);
  };

  return {
    info,
    warn,
    error,
  };
};

const toCurrentUser = ({ id, username }: Account): CurrentUser => ({
  id,
  username,
});

export const moduleContext = (
  id: string,
  storage: Storage,
  today: () => string,
  tileBadges: TileBadges,
  listActiveAccounts: () => Account[],
): ModuleContext => {
  const logger = moduleLogger(id);

  const setTileBadge = (count: TileBadgeCount): void => {
    tileBadges.set(id, count, logger);
  };

  const accounts = (): CurrentUser[] =>
    listActiveAccounts()
      .map(toCurrentUser)
      .toSorted((a, b) => a.id - b.id);

  return {
    id,
    router: Router(),
    storage,
    currentUser,
    logger,
    today,
    setTileBadge,
    accounts,
  };
};
