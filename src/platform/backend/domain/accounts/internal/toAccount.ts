import { isPartnerSlot } from '../../../../shared/partners/partnerSlots.ts';
import type { Account } from '../types.ts';
import type { UserRow } from './userRepository.ts';

const validPartnerSlot = (stored: number | null): number | null =>
  stored !== null && isPartnerSlot(stored) ? stored : null;

export const toAccount = (row: UserRow): Account => ({
  id: row.id,
  username: row.username,
  createdAt: row.created_at,
  archivedAt: row.archived_at,
  partnerSlot: validPartnerSlot(row.partner_slot),
});
