import fs from 'node:fs';
import path from 'node:path';
import { logger } from '../logger.ts';
import {
  PARTNER_ART_FOLDER,
  partnerSlotOfFileName,
} from '../../../shared/partners/partnerFiles.ts';

const MISSING_FOLDER = 'ENOENT';
const UNKNOWN_ERROR = 'unknown';

const errorCodeOf = (error: unknown): string =>
  error instanceof Error && 'code' in error ? String(error.code) : UNKNOWN_ERROR;

const slotsOf = (entries: fs.Dirent[]): number[] =>
  entries
    .filter((entry) => entry.isFile())
    .map((entry) => partnerSlotOfFileName(entry.name))
    .filter((slot) => slot !== null)
    .toSorted((a, b) => a - b);

export const partnerArtSlots = (assetsDir: string): (() => number[]) => {
  const folder = path.join(assetsDir, PARTNER_ART_FOLDER);
  let lastLoggedErrorCode: string | null = null;

  const logIfNew = (error: unknown): void => {
    const code = errorCodeOf(error);

    if (code !== lastLoggedErrorCode) {
      logger.error('Could not read the partner art folder', error);
      lastLoggedErrorCode = code;
    }
  };

  const readFolder = (): fs.Dirent[] => {
    try {
      const entries = fs.readdirSync(folder, { withFileTypes: true });
      lastLoggedErrorCode = null;
      return entries;
    } catch (error) {
      if (errorCodeOf(error) === MISSING_FOLDER) {
        lastLoggedErrorCode = null;
      } else {
        logIfNew(error);
      }

      return [];
    }
  };

  return () => slotsOf(readFolder());
};
