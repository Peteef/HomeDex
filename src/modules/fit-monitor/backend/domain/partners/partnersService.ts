import type { Storage } from '#platform/backend';
import { PARTNER_SLOT_COUNT } from '../../../shared/limits.ts';
import { invalidPartner } from './errors.ts';
import { partnerRepository } from './internal/partnerRepository.ts';

export interface PartnersService {
  slotOf(accountId: number): number | null;
  choose(accountId: number, slot: number | null): void;
}

const isSlot = (slot: number): boolean =>
  Number.isInteger(slot) && slot >= 1 && slot <= PARTNER_SLOT_COUNT;

export const partnersService = (db: Storage): PartnersService => {
  const partners = partnerRepository(db);

  const slotOf = (accountId: number): number | null => partners.slotOf(accountId);

  const choose = (accountId: number, slot: number | null): void => {
    if (slot === null) {
      partners.remove(accountId);
      return;
    }

    if (!isSlot(slot)) {
      throw invalidPartner(`The slot is not from 1 to ${String(PARTNER_SLOT_COUNT)}`);
    }

    partners.save(accountId, slot);
  };

  return {
    slotOf,
    choose,
  };
};
