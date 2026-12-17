export const PARTNER_ART_FOLDER = 'partners';

const PARTNER_FILE_PREFIX = 'partner-';
const PARTNER_FILE_EXTENSION = '.webp';
const MIN_SLOT_DIGITS = 2;

const isPartnerSlot = (value: number): boolean => Number.isSafeInteger(value) && value >= 1;

export const partnerFileName = (slot: number): string =>
  `${PARTNER_FILE_PREFIX}${String(slot).padStart(MIN_SLOT_DIGITS, '0')}${PARTNER_FILE_EXTENSION}`;

export const partnerSlotOfFileName = (fileName: string): number | null => {
  const slot = Number(
    fileName.slice(PARTNER_FILE_PREFIX.length, fileName.length - PARTNER_FILE_EXTENSION.length),
  );

  return isPartnerSlot(slot) && partnerFileName(slot) === fileName ? slot : null;
};
