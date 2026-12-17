import fs from 'node:fs';
import path from 'node:path';
import { logger } from '../logger.ts';
import {
  PARTNER_ART_FOLDER,
  partnerSlotOfFileName,
} from '../../../shared/partners/partnerFiles.ts';

const MISSING_FOLDER = 'ENOENT';

const isMissingFolder = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && error.code === MISSING_FOLDER;

const readFolder = (folder: string): fs.Dirent[] => {
  try {
    return fs.readdirSync(folder, { withFileTypes: true });
  } catch (error) {
    if (!isMissingFolder(error)) {
      logger.error('Could not read the partner art folder', error);
    }

    return [];
  }
};

export const partnerArtSlots =
  (assetsDir: string): (() => number[]) =>
  () =>
    readFolder(path.join(assetsDir, PARTNER_ART_FOLDER))
      .filter((entry) => entry.isFile())
      .map((entry) => partnerSlotOfFileName(entry.name))
      .filter((slot) => slot !== null)
      .toSorted((a, b) => a - b);
