import { describe, expect, it } from 'vitest';
import { toAccount } from '../toAccount.ts';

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
    const account = toAccount(row);

    // Then
    expect(account).toEqual({
      id: 7,
      username: 'ash',
      createdAt: 1_000,
      archivedAt: 2_000,
      partnerSlot: null,
    });
  });

  it('should map the partner slot', () => {
    // Given
    const row = {
      id: 7,
      username: 'lee',
      password_hash: 'hash',
      created_at: 1_000,
      archived_at: null,
      partner_slot: 3,
    };

    // When
    const account = toAccount(row);

    // Then
    expect(account.partnerSlot).toBe(3);
  });

  it.each([0, 13, 2.5, '3'])('should give no partner when the stored slot is %j', (stored) => {
    // Given
    const row = {
      id: 7,
      username: 'lee',
      password_hash: 'hash',
      created_at: 1_000,
      archived_at: null,
      partner_slot: stored as number,
    };

    // When
    const account = toAccount(row);

    // Then
    expect(account.partnerSlot).toBeNull();
  });
});
