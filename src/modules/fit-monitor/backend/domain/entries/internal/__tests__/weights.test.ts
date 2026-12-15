import { describe, expect, it } from 'vitest';
import { toKg, toTenths, withChanges } from '../weights.ts';

describe('weights', () => {
  describe('toTenths', () => {
    it.each([
      [127.7, 1277],
      [20, 200],
      [0.3, 3],
    ])('should give %s kg as %s tenths', (weightKg, tenths) => {
      // When / Then
      expect(toTenths(weightKg)).toBe(tenths);
    });
  });

  describe('toKg', () => {
    it.each([
      [1277, 127.7],
      [-184, -18.4],
    ])('should give %s tenths as %s kg', (tenths, weightKg) => {
      // When / Then
      expect(toKg(tenths)).toBe(weightKg);
    });
  });

  describe('withChanges', () => {
    it('should give each entry its change against the previous one', () => {
      // Given
      const entries = [
        { entryOn: '2026-06-01', weightTenths: 1290, note: null },
        { entryOn: '2026-06-04', weightTenths: 1106, note: 'Leg day' },
        { entryOn: '2026-06-08', weightTenths: 1114, note: null },
      ];

      // When / Then
      expect(withChanges(entries)).toEqual([
        { date: '2026-06-01', weightKg: 129, note: null, changeKg: null },
        { date: '2026-06-04', weightKg: 110.6, note: 'Leg day', changeKg: -18.4 },
        { date: '2026-06-08', weightKg: 111.4, note: null, changeKg: 0.8 },
      ]);
    });

    it('should give nothing when there are no entries', () => {
      // When / Then
      expect(withChanges([])).toEqual([]);
    });
  });
});
