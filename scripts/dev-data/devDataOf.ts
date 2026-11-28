import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { ModuleDevData } from '#platform/backend';
import { DevDataError } from './errors.ts';

const DEV_DATA_ENTRY = path.join('backend', 'dev-data', 'index.ts');

const isDevData = (value: unknown): value is ModuleDevData =>
  typeof value === 'object' &&
  value !== null &&
  'seed' in value &&
  typeof value.seed === 'function' &&
  'wipe' in value &&
  typeof value.wipe === 'function';

export const devDataOf = async (moduleDir: string): Promise<ModuleDevData | null> => {
  const file = path.join(moduleDir, DEV_DATA_ENTRY);

  if (!fs.existsSync(file)) {
    return null;
  }

  const { devData } = (await import(pathToFileURL(file).href)) as Record<string, unknown>;

  if (!isDevData(devData)) {
    throw new DevDataError(
      `${DEV_DATA_ENTRY} of module "${path.basename(moduleDir)}" must export devData with seed and wipe`,
    );
  }

  return devData;
};
