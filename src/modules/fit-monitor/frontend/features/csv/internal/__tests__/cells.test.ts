import { describe, expect, it } from 'vitest';
import { cellAt, isBlankCell } from '../cells.ts';

describe('cells', () => {
  describe('cellAt', () => {
    it('should give the cell without the spaces around it', () => {
      // When / Then
      expect(cellAt(['2026-12-01', ' Leg day '], 1)).toBe('Leg day');
    });

    it.each([2, -1])('should give an empty text for the missing column %i', (column) => {
      // When / Then
      expect(cellAt(['2026-12-01', '80'], column)).toBe('');
    });
  });

  describe('isBlankCell', () => {
    it.each(['', '  ', '\t'])('should find %j blank', (cell) => {
      // When / Then
      expect(isBlankCell(cell)).toBe(true);
    });

    it('should not find a cell with text blank', () => {
      // When / Then
      expect(isBlankCell(' 80 ')).toBe(false);
    });
  });
});
