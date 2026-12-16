import path from 'node:path';
import type { Storage } from '#platform/backend';
import { moduleTestStorage } from '#platform/backend/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { partnerRepository } from '../partnerRepository.ts';

const MODULE_DIR = path.resolve(import.meta.dirname, '../../../../..');
const ALEX = 1;
const SAM = 2;

const newRepository = () => {
  const storage = moduleTestStorage(MODULE_DIR);
  return {
    storage,
    partners: partnerRepository(storage),
  };
};

const updatedAtOf = (storage: Storage, accountId: number): number | undefined =>
  storage
    .prepare<[number], { updated_at: number }>(
      'SELECT updated_at FROM fit_monitor_partners WHERE account_id = ?',
    )
    .get(accountId)?.updated_at;

describe('partner repository', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('save and slotOf', () => {
    it("should read back the account's slot", () => {
      // Given
      const { partners } = newRepository();
      partners.save(ALEX, 3);
      partners.save(SAM, 7);

      // When / Then
      expect(partners.slotOf(ALEX)).toBe(3);
      expect(partners.slotOf(SAM)).toBe(7);
    });

    it('should give null for an account without a row', () => {
      // Given
      const { partners } = newRepository();

      // When / Then
      expect(partners.slotOf(ALEX)).toBeNull();
    });

    it('should replace the slot and its time when saved again', () => {
      // Given
      vi.useFakeTimers({ now: 1_000 });
      const { storage, partners } = newRepository();
      partners.save(ALEX, 3);
      vi.setSystemTime(2_000);

      // When
      partners.save(ALEX, 5);

      // Then
      expect(partners.slotOf(ALEX)).toBe(5);
      expect(updatedAtOf(storage, ALEX)).toBe(2_000);
    });
  });

  describe('remove', () => {
    it("should delete only the account's row", () => {
      // Given
      const { partners } = newRepository();
      partners.save(ALEX, 3);
      partners.save(SAM, 7);

      // When
      partners.remove(ALEX);

      // Then
      expect(partners.slotOf(ALEX)).toBeNull();
      expect(partners.slotOf(SAM)).toBe(7);
    });
  });
});
