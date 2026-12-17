import type { Account } from '../types.ts';
import type { UserRow } from './userRepository.ts';

const shownPartnerSlot = (
  stored: number | null,
  availableSlots: readonly number[],
): number | null => (stored !== null && availableSlots.includes(stored) ? stored : null);

export const toAccount = (row: UserRow, availableSlots: readonly number[]): Account => ({
  id: row.id,
  username: row.username,
  createdAt: row.created_at,
  archivedAt: row.archived_at,
  partnerSlot: shownPartnerSlot(row.partner_slot, availableSlots),
});
