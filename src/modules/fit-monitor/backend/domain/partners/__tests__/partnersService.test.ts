import path from 'node:path';
import { moduleTestStorage } from '#platform/backend/testing';
import { describe, expect, it } from 'vitest';
import { PartnerError } from '../errors.ts';
import { partnersService } from '../partnersService.ts';

const MODULE_DIR = path.resolve(import.meta.dirname, '../../../..');
const ALEX = 1;
const SAM = 2;

const newService = () => partnersService(moduleTestStorage(MODULE_DIR));

describe('partnersService', () => {
  describe('slotOf', () => {
    it('should give null when no partner was chosen', () => {
      // Given
      const partners = newService();

      // When / Then
      expect(partners.slotOf(ALEX)).toBeNull();
    });
  });

  describe('choose', () => {
    it('should store a slot', () => {
      // Given
      const partners = newService();

      // When
      partners.choose(ALEX, 3);

      // Then
      expect(partners.slotOf(ALEX)).toBe(3);
      expect(partners.slotOf(SAM)).toBeNull();
    });

    it('should replace a slot', () => {
      // Given
      const partners = newService();
      partners.choose(ALEX, 3);

      // When
      partners.choose(ALEX, 12);

      // Then
      expect(partners.slotOf(ALEX)).toBe(12);
    });

    it('should clear it with null', () => {
      // Given
      const partners = newService();
      partners.choose(ALEX, 3);

      // When
      partners.choose(ALEX, null);

      // Then
      expect(partners.slotOf(ALEX)).toBeNull();
    });

    it('should do nothing when null clears no partner', () => {
      // Given
      const partners = newService();

      // When
      partners.choose(ALEX, null);

      // Then
      expect(partners.slotOf(ALEX)).toBeNull();
    });

    it.each([0, 13, 2.5])('should refuse slot %s', (slot) => {
      // Given
      const partners = newService();
      partners.choose(ALEX, 3);

      // When / Then
      expect(() => {
        partners.choose(ALEX, slot);
      }).toThrow(PartnerError);

      expect(() => {
        partners.choose(ALEX, slot);
      }).toThrow(expect.objectContaining({ code: 'invalid' }));

      expect(partners.slotOf(ALEX)).toBe(3);
    });
  });
});
