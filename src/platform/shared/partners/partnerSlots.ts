export const PARTNER_SLOT_COUNT = 12;

export const isPartnerSlot = (value: number): boolean =>
  Number.isInteger(value) && value >= 1 && value <= PARTNER_SLOT_COUNT;
