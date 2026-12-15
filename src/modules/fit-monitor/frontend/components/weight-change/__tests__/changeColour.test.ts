import { describe, expect, it } from 'vitest';
import { changeColour, changeStrength } from '../changeColour.ts';

describe('changeColour', () => {
  describe('changeStrength', () => {
    it('should give no strength when there is no change or no earlier entry', () => {
      // When / Then
      expect(changeStrength(0)).toBe(0);
      expect(changeStrength(null)).toBe(0);
    });

    it('should grow with the size of a loss or a gain', () => {
      // When / Then
      expect(changeStrength(-0.1)).toBe(0.1);
      expect(changeStrength(0.4)).toBe(0.4);
    });

    it('should give full strength from 1 kg', () => {
      // When / Then
      expect(changeStrength(-1)).toBe(1);
      expect(changeStrength(1)).toBe(1);
      expect(changeStrength(2.5)).toBe(1);
    });
  });

  describe('changeColour', () => {
    it('should mix green into the neutral colour for a loss', () => {
      // When / Then
      expect(changeColour(-0.4)).toBe(
        'color-mix(in oklab, var(--color-dex-green-text) 40%, var(--color-dex-ink-muted))',
      );
    });

    it('should mix red into the neutral colour for a gain', () => {
      // When / Then
      expect(changeColour(0.3)).toBe(
        'color-mix(in oklab, var(--color-dex-red-text) 30%, var(--color-dex-ink-muted))',
      );
    });

    it('should give the full colour for a change over a period', () => {
      // When / Then
      expect(changeColour(-18.4)).toBe(
        'color-mix(in oklab, var(--color-dex-green-text) 100%, var(--color-dex-ink-muted))',
      );
    });

    it('should give the neutral colour when there is no change or no earlier entry', () => {
      // When / Then
      expect(changeColour(0)).toBe('var(--color-dex-ink-muted)');
      expect(changeColour(null)).toBe('var(--color-dex-ink-muted)');
    });
  });
});
