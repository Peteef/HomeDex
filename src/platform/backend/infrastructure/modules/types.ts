import type { Request, Router } from 'express';
import type { ModuleManifest } from '../../../shared/manifest/manifestSchema.ts';
import type { CurrentUser } from '../../domain/auth/index.ts';
import type { Logger } from '../logger.ts';
import type { Storage } from '../storage/index.ts';
import type { TileBadgeCount } from './tileBadges.ts';

export interface AccountSummary {
  id: number;
  username: string;
  partnerSlot: number | null;
}

export interface ModuleContext {
  id: string;
  // Mounted at /api/m/<id>, behind the login.
  router: Router;
  storage: Storage;
  currentUser: (req: Request) => CurrentUser;
  logger: Logger;
  // Today's date as YYYY-MM-DD in the household time zone (TZ).
  today: () => string;
  // The platform calls `count` with the account id of the user the tiles are listed for, on every
  // tiles request, so it must be cheap and synchronous. A module sets its badge at most once, in
  // `register`.
  setTileBadge: (count: TileBadgeCount) => void;
  // The active accounts, sorted by id. Read on every call, so a renamed account has its new name
  // and an archived one drops out at once.
  accounts: () => AccountSummary[];
}

export type RegisterModule = (ctx: ModuleContext) => void;

export interface DevDataContext {
  storage: Storage;
  today: string;
  accounts: readonly [CurrentUser, ...CurrentUser[]];
}

export interface ModuleDevData {
  seed: (ctx: DevDataContext) => number[];
  wipe: (storage: Storage, ids: readonly number[]) => void;
}

export interface LoadedModule {
  manifest: ModuleManifest;
  register: RegisterModule | null;
  migrationsDir: string | null;
}
