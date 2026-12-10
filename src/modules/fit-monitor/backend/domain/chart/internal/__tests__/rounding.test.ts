import { describe, expect, it } from 'vitest';
import { roundedKg, roundedToOneDecimal } from '../rounding.ts';

describe('rounding', () => {
  describe('roundedKg', () => {
    it.each([
      [1277, 127.7],
      [995.5, 99.6],
      [995.4, 99.5],
      [-184, -18.4],
      [-30.44, -3],
      [-30.5, -3.1],
    ])('should give %s tenths as %s kg', (tenths, kg) => {
      // When / Then
      expect(roundedKg(tenths)).toBe(kg);
    });
  });

  describe('roundedToOneDecimal', () => {
    it.each([
      [-14.263565891472869, -14.3],
      [12.25, 12.3],
      [-12.25, -12.3],
      [12.24, 12.2],
    ])('should round %s to %s', (value, rounded) => {
      // When / Then
      expect(roundedToOneDecimal(value)).toBe(rounded);
    });
  });
});
