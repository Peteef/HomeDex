import { describe, expect, it } from 'vitest';
import { toAccount } from '../toAccount.ts';

const PARTNER_ART = [3, 12];

const rowWithSlot = (partnerSlot: number | null) => ({
  id: 7,
  username: 'lee',
  password_hash: 'hash',
  created_at: 1_000,
  archived_at: null,
  partner_slot: partnerSlot,
});

describe('toAccount', () => {
  it('should map the row to an account without the password hash when given a user row', () => {
    // Given
    const row = {
      id: 7,
      username: 'ash',
      password_hash: 'hash',
      created_at: 1_000,
      archived_at: 2_000,
      partner_slot: null,
    };

    // When
    const account = toAccount(row, PARTNER_ART);

    // Then
    expect(account).toEqual({
      id: 7,
      username: 'ash',
      createdAt: 1_000,
      archivedAt: 2_000,
      partnerSlot: null,
    });
  });

  it('should map the partner slot when it has art', () => {
    // When
    const account = toAccount(rowWithSlot(3), PARTNER_ART);

    // Then
    expect(account.partnerSlot).toBe(3);
  });

  it('should give no partner when the stored slot has no art', () => {
    // When
    const account = toAccount(rowWithSlot(5), PARTNER_ART);

    // Then
    expect(account.partnerSlot).toBeNull();
  });

  it.each([0, 2.5, '3'])('should give no partner when the stored slot is %j', (stored) => {
    // When
    const account = toAccount(rowWithSlot(stored as number), PARTNER_ART);

    // Then
    expect(account.partnerSlot).toBeNull();
  });
});
