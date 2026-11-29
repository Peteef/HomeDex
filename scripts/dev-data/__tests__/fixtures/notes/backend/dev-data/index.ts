import type { ModuleDevData } from '#platform/backend';

export const devData: ModuleDevData = {
  seed: () => [1],
  wipe: () => undefined,
};
