import type { Logger } from '../logger.ts';
import { ModuleError } from './errors.ts';

const NOT_A_WHOLE_NUMBER = 'The tile badge count is not a whole number';

export type TileBadgeCount = (accountId: number) => number;

export interface TileBadges {
  set: (moduleId: string, count: TileBadgeCount, logger: Logger) => void;
  countOnBadge: (moduleId: string, accountId: number) => number;
}

interface RegisteredBadge {
  count: TileBadgeCount;
  logger: Logger;
}

const safeCount = ({ count, logger }: RegisteredBadge, accountId: number): number => {
  try {
    const value = count(accountId);

    if (!Number.isInteger(value)) {
      throw new ModuleError(NOT_A_WHOLE_NUMBER);
    }

    return Math.max(value, 0);
  } catch (error) {
    logger.error(`The tile badge failed for account ${String(accountId)}`, error);
    return 0;
  }
};

export const tileBadges = (): TileBadges => {
  // Filled while the modules register, after the services that read it were built.
  const badges = new Map<string, RegisteredBadge>();

  const set = (moduleId: string, count: TileBadgeCount, logger: Logger): void => {
    if (badges.has(moduleId)) {
      throw new ModuleError(`Module "${moduleId}" set its tile badge twice`);
    }

    badges.set(moduleId, { count, logger });
  };

  const countOnBadge = (moduleId: string, accountId: number): number => {
    const badge = badges.get(moduleId);
    return badge ? safeCount(badge, accountId) : 0;
  };

  return {
    set,
    countOnBadge,
  };
};
