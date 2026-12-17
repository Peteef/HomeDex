import { describe, expect, it } from 'vitest';
import { partnerFileName, partnerSlotOfFileName } from '../partnerFiles.ts';

describe('partnerFiles', () => {
  describe('partnerFileName', () => {
    it('should pad the slot to two digits', () => {
      // When / Then
      expect(partnerFileName(3)).toBe('partner-03.webp');
      expect(partnerFileName(12)).toBe('partner-12.webp');
    });

    it('should keep every digit of a slot above 99', () => {
      // When / Then
      expect(partnerFileName(123)).toBe('partner-123.webp');
    });
  });

  describe('partnerSlotOfFileName', () => {
    it.each([
      ['partner-01.webp', 1],
      ['partner-12.webp', 12],
      ['partner-99.webp', 99],
      ['partner-123.webp', 123],
    ])('should read %s as slot %s', (fileName, slot) => {
      // When / Then
      expect(partnerSlotOfFileName(fileName)).toBe(slot);
    });

    it.each([
      'partner-1.webp',
      'partner-001.webp',
      'partner-00.webp',
      'Partner-01.webp',
      'partner-01.WEBP',
      'partner-01.png',
      'partner-01.webp.bak',
      '.partner-01.webp',
      'partner- 1.webp',
      'partner-1e3.webp',
      'partner-01.5.webp',
      'partner-99999999999999999999.webp',
      'partner-.webp',
      'banner.webp',
      '',
    ])('should ignore %j', (fileName) => {
      // When / Then
      expect(partnerSlotOfFileName(fileName)).toBeNull();
    });
  });
});
