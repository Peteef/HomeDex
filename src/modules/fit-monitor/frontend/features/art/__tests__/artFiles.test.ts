import { describe, expect, it } from 'vitest';
import { PARTNER_FILE_PREFIX, partnerFile } from '../artFiles.ts';

describe('artFiles', () => {
  describe('partnerFile', () => {
    it('should pad the slot to two digits', () => {
      // When / Then
      expect(partnerFile(3)).toBe('partner-03.webp');
      expect(partnerFile(12)).toBe('partner-12.webp');
    });

    it('should start with the prefix', () => {
      // When / Then
      expect(partnerFile(7).startsWith(PARTNER_FILE_PREFIX)).toBe(true);
    });
  });
});
