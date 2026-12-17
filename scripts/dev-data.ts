import path from 'node:path';
import { parseArgs } from 'node:util';
import type { CurrentUser } from '#platform/backend';
import type { Account } from '../src/platform/backend/domain/accounts/index.ts';
import { domainServices } from '../src/platform/backend/domain/services.ts';
import { UsageError } from '../src/platform/backend/infrastructure/cli/errors.ts';
import { terminalPrompts } from '../src/platform/backend/infrastructure/cli/prompt.ts';
import { dateOf } from '../src/platform/backend/infrastructure/clock/dateOf.ts';
import { loadConfig, loadEnvFile } from '../src/platform/backend/infrastructure/config.ts';
import { ConfigError } from '../src/platform/backend/infrastructure/errors.ts';
import { ModuleError } from '../src/platform/backend/infrastructure/modules/errors.ts';
import { loadModules } from '../src/platform/backend/infrastructure/modules/loadModules.ts';
import { migrateModules } from '../src/platform/backend/infrastructure/modules/migrateModules.ts';
import type { LoadedModule } from '../src/platform/backend/infrastructure/modules/types.ts';
import { partnerArtSlots } from '../src/platform/backend/infrastructure/partners/partnerArtSlots.ts';
import {
  MigrationError,
  openStorage,
} from '../src/platform/backend/infrastructure/storage/index.ts';
import type { Storage } from '../src/platform/backend/infrastructure/storage/index.ts';
import { devDataCommands } from './dev-data/devDataCommands.ts';
import type { DevDataCommands, DevDataModule } from './dev-data/devDataCommands.ts';
import { devDataOf } from './dev-data/devDataOf.ts';
import { DevDataError } from './dev-data/errors.ts';
import { moduleTables } from './dev-data/moduleTables.ts';

const USAGE = `Usage: npm run dev-data -- <command> [options]

Commands:
  seed                Add each module's mock data, replacing the mock data added before
  wipe                Remove the mock data, keeping everything else
  wipe --all [--yes]  Delete all data of the modules

Options:
  --module <id>       Only this module

Accounts, sessions and tiles are never touched.`;

const MODULES_DIR = path.join(import.meta.dirname, '..', 'src', 'modules');
const PRODUCTION = 'production';
const EXIT_FAILURE = 1;

const options = {
  module: { type: 'string' },
  all: { type: 'boolean' },
  yes: { type: 'boolean' },
} as const;

const pickModules = (modules: LoadedModule[], moduleId: string | undefined): LoadedModule[] => {
  if (moduleId === undefined) {
    return modules;
  }

  const picked = modules.filter(({ manifest }) => manifest.id === moduleId);

  if (picked.length === 0) {
    const known = modules.map(({ manifest }) => manifest.id).join(', ');
    throw new UsageError(`No enabled module "${moduleId}"; the modules are: ${known}`);
  }

  return picked;
};

const toDevDataModule = async (db: Storage, module: LoadedModule): Promise<DevDataModule> => ({
  id: module.manifest.id,
  devData: await devDataOf(path.join(MODULES_DIR, module.manifest.id)),
  tables: moduleTables(db, module.migrationsDir),
});

const toCurrentUser = ({ id, username }: Account): CurrentUser => ({
  id,
  username,
});

const confirmWipeAll = async (moduleIds: string[], yes: boolean): Promise<boolean> => {
  if (yes) {
    return true;
  }

  const prompts = terminalPrompts();

  if (!prompts.hasTerminal()) {
    throw new UsageError('Add --yes to delete all data without a terminal to confirm in');
  }

  return prompts.confirm(`Delete all data of ${moduleIds.join(', ')}? Accounts stay.`);
};

const wipeAllConfirmed = async (
  { wipeAll }: DevDataCommands,
  moduleIds: string[],
  yes: boolean,
): Promise<void> => {
  if (await confirmWipeAll(moduleIds, yes)) {
    wipeAll();
  } else {
    console.log('Nothing deleted.');
  }
};

const run = async (argv: string[]): Promise<void> => {
  const {
    values,
    positionals: [command, ...extra],
  } = parseArgs({ args: argv, options, allowPositionals: true });

  if ((command !== 'seed' && command !== 'wipe') || extra.length > 0) {
    throw new UsageError(USAGE);
  }

  loadEnvFile();
  const config = loadConfig();

  if (config.NODE_ENV === PRODUCTION) {
    throw new UsageError('Mock data is never added to or wiped from a production database');
  }

  const db = openStorage(path.resolve(config.DATA_DIR));

  try {
    const loaded = pickModules(await loadModules(MODULES_DIR), values.module);
    migrateModules(db, loaded);
    const modules = await Promise.all(loaded.map((module) => toDevDataModule(db, module)));

    const { accounts } = domainServices(db, {
      sessionTtlDays: config.SESSION_TTL_DAYS,
      availablePartnerSlots: partnerArtSlots(path.resolve(config.ASSETS_DIR)),
    });

    const commands = devDataCommands(db, {
      modules,
      today: dateOf(Date.now(), config.TZ),
      accounts: accounts.list().map(toCurrentUser),
    });

    if (command === 'seed') {
      commands.seed();
    } else if (values.all) {
      await wipeAllConfirmed(
        commands,
        modules.map(({ id }) => id),
        values.yes ?? false,
      );
    } else {
      commands.wipe();
    }
  } finally {
    db.close();
  }
};

// util.parseArgs reports bad options as a TypeError with a code.
const isExpected = (error: unknown): error is Error =>
  error instanceof UsageError ||
  error instanceof DevDataError ||
  error instanceof ConfigError ||
  error instanceof ModuleError ||
  error instanceof MigrationError ||
  (error instanceof TypeError && 'code' in error);

try {
  await run(process.argv.slice(2));
} catch (error) {
  console.error(isExpected(error) ? error.message : error);
  process.exitCode = EXIT_FAILURE;
}
