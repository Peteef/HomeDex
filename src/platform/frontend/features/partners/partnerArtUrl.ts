import { assetUrl } from '../../lib/media/index.ts';

const PARTNER_ART_FOLDER = 'partners';
const PARTNER_FILE_PREFIX = 'partner-';
const PARTNER_FILE_EXTENSION = '.webp';
const SLOT_DIGITS = 2;

const partnerFile = (slot: number): string =>
  `${PARTNER_FILE_PREFIX}${String(slot).padStart(SLOT_DIGITS, '0')}${PARTNER_FILE_EXTENSION}`;

export const partnerArtUrl = (slot: number): string =>
  assetUrl(`${PARTNER_ART_FOLDER}/${partnerFile(slot)}`);
