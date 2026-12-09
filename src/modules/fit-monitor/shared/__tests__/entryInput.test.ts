import { describe, expect, it } from 'vitest';
import { entryInputSchema, isEntryDate, parseWeight } from '../entryInput.ts';

describe('entryInput', () => {
  describe('parseWeight', () => {
    it('should read a point decimal', () => {
      // When / Then
      expect(parseWeight('127.7')).toBe(127.7);
    });

    it('should read a comma decimal', () => {
      // When / Then
      expect(parseWeight('127,7')).toBe(127.7);
    });

    it('should read a whole number', () => {
      // When / Then
      expect(parseWeight('128')).toBe(128);
    });

    it('should trim spaces', () => {
      // When / Then
      expect(parseWeight('  127,7 ')).toBe(127.7);
    });

    it('should return null when the text is empty', () => {
      // When / Then
      expect(parseWeight('')).toBeNull();
      expect(parseWeight('   ')).toBeNull();
    });

    it('should return null when the text has letters', () => {
      // When / Then
      expect(parseWeight('127.7 kg')).toBeNull();
      expect(parseWeight('1e2')).toBeNull();
      expect(parseWeight('abc')).toBeNull();
    });

    it('should return null when the text has two separators', () => {
      // When / Then
      expect(parseWeight('1.2.3')).toBeNull();
      expect(parseWeight('127,7.5')).toBeNull();
    });

    it('should return null when a separator has no digits on one side', () => {
      // When / Then
      expect(parseWeight('.5')).toBeNull();
      expect(parseWeight('5.')).toBeNull();
      expect(parseWeight('80,')).toBeNull();
    });

    it('should return null when the text has a sign', () => {
      // When / Then
      expect(parseWeight('-80')).toBeNull();
      expect(parseWeight('+80')).toBeNull();
    });
  });

  describe('isEntryDate', () => {
    it('should accept a real date', () => {
      // When / Then
      expect(isEntryDate('2026-12-08')).toBe(true);
    });

    it('should accept 29 February in a leap year', () => {
      // When / Then
      expect(isEntryDate('2024-02-29')).toBe(true);
    });

    it('should reject 29 February in another year', () => {
      // When / Then
      expect(isEntryDate('2023-02-29')).toBe(false);
    });

    it('should reject a day or a month that does not exist', () => {
      // When / Then
      expect(isEntryDate('2026-04-31')).toBe(false);
      expect(isEntryDate('2026-13-01')).toBe(false);
      expect(isEntryDate('2026-00-10')).toBe(false);
    });

    it('should reject a year before 100', () => {
      // When / Then
      expect(isEntryDate('0050-01-01')).toBe(false);
    });

    it('should reject another format', () => {
      // When / Then
      expect(isEntryDate('08.12.2026')).toBe(false);
      expect(isEntryDate('2026-12-8')).toBe(false);
      expect(isEntryDate('2026-12-08T10:00')).toBe(false);
      expect(isEntryDate('')).toBe(false);
    });
  });

  describe('entryInputSchema', () => {
    const accepts = (weightKg: number): boolean =>
      entryInputSchema.safeParse({ weightKg, note: null }).success;

    it('should accept 20.0 and 300.0', () => {
      // When / Then
      expect(entryInputSchema.safeParse({ weightKg: 20, note: null }).success).toBe(true);
      expect(entryInputSchema.safeParse({ weightKg: 300, note: null }).success).toBe(true);
    });

    it('should reject 19.9 and 300.1', () => {
      // When / Then
      expect(entryInputSchema.safeParse({ weightKg: 19.9, note: null }).success).toBe(false);
      expect(entryInputSchema.safeParse({ weightKg: 300.1, note: null }).success).toBe(false);
    });

    it('should accept one decimal when the arithmetic left a rounding error', () => {
      // Given
      const weightKg = 0.1 * 3 * 100;

      // When / Then
      expect(entryInputSchema.safeParse({ weightKg, note: null }).success).toBe(true);
    });

    it('should accept every one-decimal weight from 20.0 to 300.0', () => {
      // Given
      const tenths = Array.from({ length: 2801 }, (_, index) => 200 + index);

      // When
      const rejected = tenths.filter(
        (tenth) =>
          !accepts(tenth / 10) || !accepts(parseWeight((tenth / 10).toFixed(1)) ?? Number.NaN),
      );

      // Then
      expect(rejected).toEqual([]);
    });

    it('should reject every two-decimal weight in the range', () => {
      // Given
      const hundredths = Array.from({ length: 28001 }, (_, index) => 2000 + index).filter(
        (hundredth) => hundredth % 10 !== 0,
      );

      // When
      const accepted = hundredths.filter((hundredth) => accepts(hundredth / 100));

      // Then
      expect(accepted).toEqual([]);
    });

    it('should reject two decimals', () => {
      // When / Then
      expect(entryInputSchema.safeParse({ weightKg: 127.75, note: null }).success).toBe(false);
      expect(entryInputSchema.safeParse({ weightKg: 127.01, note: null }).success).toBe(false);
    });

    it('should turn an empty note into null', () => {
      // When
      const empty = entryInputSchema.parse({ weightKg: 127.7, note: '' });
      const spaces = entryInputSchema.parse({ weightKg: 127.7, note: '   ' });

      // Then
      expect(empty).toEqual({ weightKg: 127.7, note: null });
      expect(spaces).toEqual({ weightKg: 127.7, note: null });
    });

    it('should trim the note', () => {
      // When
      const input = entryInputSchema.parse({ weightKg: 127.7, note: '  After a run \n' });

      // Then
      expect(input).toEqual({ weightKg: 127.7, note: 'After a run' });
    });

    it('should accept a note of 200 characters after trimming', () => {
      // When / Then
      expect(entryInputSchema.parse({ weightKg: 127.7, note: ` ${'a'.repeat(200)} ` })).toEqual({
        weightKg: 127.7,
        note: 'a'.repeat(200),
      });
    });

    it('should reject a note over 200 characters', () => {
      // When / Then
      expect(entryInputSchema.safeParse({ weightKg: 127.7, note: 'a'.repeat(201) }).success).toBe(
        false,
      );
    });

    it('should reject a missing weight or note', () => {
      // When / Then
      expect(entryInputSchema.safeParse({ note: null }).success).toBe(false);
      expect(entryInputSchema.safeParse({ weightKg: 127.7 }).success).toBe(false);
    });
  });
});
