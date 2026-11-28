import type { Request, Router } from 'express';
import type { ModuleManifest } from '../../../shared/manifest/manifestSchema.ts';
import type { CurrentUser } from '../../domain/auth/index.ts';
import type { Logger } from '../logger.ts';
import type { Storage } from '../storage/index.ts';

export interface ModuleContext {
  id: string;
  // Mounted at /api/m/<id>, behind the login.
  router: Router;
  storage: Storage;
  currentUser: (req: Request) => CurrentUser;
  logger: Logger;
  // Today's date as YYYY-MM-DD in the household time zone (TZ).
  today: () => string;
  // The platform calls `count` on every tiles request, so it must be cheap and synchronous.
  // A module sets its badge at most once, in `register`.
  setTileBadge: (count: () => number) => void;
}

export type RegisterModule = (ctx: ModuleContext) => void;

export interface DevDataContext {
  storage: Storage;
  // Today's date as YYYY-MM-DD in the household time zone, as ctx.today() gives it.
  today: string;
  accounts: readonly [CurrentUser, ...CurrentUser[]];
}

// Mock data for testing by hand, exported as `devData` from backend/dev-data/index.ts. Only
// `npm run dev-data` runs it; the server and the Docker image never see it.
export interface ModuleDevData {
  // Adds the mock data and returns the ids of what it added, which `wipe` gets back later.
  seed: (ctx: DevDataContext) => number[];
  // Removes what `seed` added, skipping ids that are already gone.
  wipe: (storage: Storage, ids: readonly number[]) => void;
}

export interface LoadedModule {
  manifest: ModuleManifest;
  register: RegisterModule | null;
  migrationsDir: string | null;
}
