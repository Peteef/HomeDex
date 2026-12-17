import { describe, expect, it } from 'vitest';
import { isPartnerSlot } from '../partnerSlots.ts';

describe('partnerSlots', () => {
  describe('isPartnerSlot', () => {
    it.each([1, 12])('should accept %s', (slot) => {
      // When / Then
      expect(isPartnerSlot(slot)).toBe(true);
    });

    it.each([0, 13, 2.5])('should refuse %s', (slot) => {
      // When / Then
      expect(isPartnerSlot(slot)).toBe(false);
    });
  });
});
