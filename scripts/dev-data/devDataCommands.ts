import type { CurrentUser, DevDataContext, ModuleDevData } from '#platform/backend';
import type { Storage } from '../../src/platform/backend/infrastructure/storage/index.ts';
import { DevDataError } from './errors.ts';
import { deleteRows } from './moduleTables.ts';
import { seededRecords } from './seededRecords.ts';

export interface DevDataModule {
  id: string;
  devData: ModuleDevData | null;
  tables: readonly string[];
}

export interface DevDataCommandsOptions {
  modules: readonly DevDataModule[];
  today: string;
  accounts: readonly CurrentUser[];
}

export interface DevDataCommands {
  seed: () => void;
  wipe: () => void;
  wipeAll: () => void;
}

const counted = (count: number, noun: string): string =>
  `${String(count)} ${noun}${count === 1 ? '' : 's'}`;

export const devDataCommands = (
  db: Storage,
  { modules, today, accounts }: DevDataCommandsOptions,
): DevDataCommands => {
  const records = seededRecords(db);

  const requireAccounts = (): DevDataContext['accounts'] => {
    const [first, ...rest] = accounts;

    if (first === undefined) {
      throw new DevDataError(
        'Mock data needs an account to act as, create one with: npm run users -- create',
      );
    }

    return [first, ...rest];
  };

  const seedModule = (id: string, devData: ModuleDevData, ctx: DevDataContext): number =>
    db.transaction(() => {
      devData.wipe(db, records.idsOf(id));
      const ids = devData.seed(ctx);
      records.replace(id, ids);
      return ids.length;
    })();

  const wipeModule = (id: string, devData: ModuleDevData): number =>
    db.transaction(() => {
      const ids = records.idsOf(id);
      devData.wipe(db, ids);
      records.clear(id);
      return ids.length;
    })();

  const wipeModuleTables = (id: string, tables: readonly string[]): void => {
    db.transaction(() => {
      deleteRows(db, tables);
      records.clear(id);
    })();
  };

  const seed = (): void => {
    const ctx = { storage: db, today, accounts: requireAccounts() };

    for (const { id, devData } of modules) {
      if (devData === null) {
        console.log(`${id}: no mock data`);
      } else {
        console.log(`${id}: added ${counted(seedModule(id, devData, ctx), 'mock record')}`);
      }
    }
  };

  const wipe = (): void => {
    for (const { id, devData } of modules) {
      if (devData === null) {
        console.log(`${id}: no mock data`);
      } else {
        console.log(`${id}: removed ${counted(wipeModule(id, devData), 'mock record')}`);
      }
    }
  };

  const wipeAll = (): void => {
    for (const { id, tables } of modules) {
      wipeModuleTables(id, tables);
      console.log(`${id}: emptied ${counted(tables.length, 'table')}`);
    }
  };

  return {
    seed,
    wipe,
    wipeAll,
  };
};
