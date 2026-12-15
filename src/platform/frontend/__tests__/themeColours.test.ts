import { describe, expect, it } from 'vitest';
import {
  colourOver,
  contrastRatio,
  DAY_PALETTE,
  THEME_PALETTES,
  tokenColour,
  tokenOver,
  tokenValue,
} from './themeColours.ts';
import type { Rgb, ThemePalette } from './themeColours.ts';

const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];

const themePalette = (theme: string): ThemePalette => {
  const palette = new Map(THEME_PALETTES).get(theme);

  if (palette === undefined) {
    throw new Error(`Missing theme ${theme}`);
  }

  return palette;
};

describe('themeColours', () => {
  describe('THEME_PALETTES', () => {
    it('should list the day theme first when the stylesheet has other themes', () => {
      // When / Then
      expect(THEME_PALETTES.map(([theme]) => theme)).toEqual(['day', 'night']);
    });

    it('should give the day palette when the theme is day', () => {
      // When / Then
      expect(themePalette('day')).toBe(DAY_PALETTE);
    });
  });

  describe('tokenValue', () => {
    it('should give the value as written when the palette has the token', () => {
      // Given
      const palette = new Map([['glass', 'rgb(1 2 3 / 0.5)']]);

      // When / Then
      expect(tokenValue(palette, 'glass')).toBe('rgb(1 2 3 / 0.5)');
    });

    it('should throw when the palette has no such token', () => {
      // Given
      const palette = new Map([['glass', 'rgb(1 2 3 / 0.5)']]);

      // When / Then
      expect(() => tokenValue(palette, 'missing')).toThrow('Missing token missing');
    });
  });

  describe('tokenColour', () => {
    it("should give the theme's own colour when the theme overrides the token", () => {
      // When
      const colour = tokenColour(themePalette('night'), 'dex-ink');

      // Then
      expect(colour).toEqual([246, 237, 220]);
    });

    it('should give the day colour when the theme does not override the token', () => {
      // When
      const colour = tokenColour(themePalette('night'), 'dex-red');

      // Then
      expect(colour).toEqual([200, 32, 47]);
    });

    it('should throw when the token is not a hex colour', () => {
      // Given
      const palette = new Map([['glass', 'rgb(1 2 3 / 0.5)']]);

      // When / Then
      expect(() => tokenColour(palette, 'glass')).toThrow('Token glass is not a hex colour');
    });
  });

  describe('colourOver', () => {
    it('should round each channel of the blend when the colour is half see-through', () => {
      // When
      const colour = colourOver(BLACK, 0.5, WHITE);

      // Then
      expect(colour).toEqual([128, 128, 128]);
    });

    it('should give the colour itself when it is opaque', () => {
      // When
      const colour = colourOver([10, 20, 30], 1, WHITE);

      // Then
      expect(colour).toEqual([10, 20, 30]);
    });
  });

  describe('tokenOver', () => {
    it("should lay the token's colour over the background when the token has an alpha", () => {
      // Given
      const palette = new Map([['glass', 'rgb(100 200 0 / 0.25)']]);

      // When
      const colour = tokenOver(palette, 'glass', WHITE);

      // Then
      expect(colour).toEqual([216, 241, 191]);
    });

    it('should throw when the token is not an rgb() with alpha', () => {
      // Given
      const palette = new Map([['ink', '#000000']]);

      // When / Then
      expect(() => tokenOver(palette, 'ink', WHITE)).toThrow(
        'Token ink is not an rgb() with alpha',
      );
    });
  });

  describe('contrastRatio', () => {
    it('should give 21:1 when the colours are black and white', () => {
      // When
      const ratio = contrastRatio(BLACK, WHITE);

      // Then
      expect(ratio).toBe(21);
    });

    it('should weigh red, green and blue as WCAG does when the colour is not grey', () => {
      // When
      const ratio = contrastRatio([200, 32, 47], WHITE);

      // Then
      expect(ratio).toBeCloseTo(5.67, 2);
    });

    it('should give the same ratio when the colours swap places', () => {
      // When
      const ratio = contrastRatio(WHITE, [200, 32, 47]);

      // Then
      expect(ratio).toBeCloseTo(5.67, 2);
    });

    it('should give 1:1 when the colours are the same', () => {
      // When
      const ratio = contrastRatio([200, 32, 47], [200, 32, 47]);

      // Then
      expect(ratio).toBe(1);
    });

    it('should give the WCAG ratio when the colours are grey and white', () => {
      // When
      const ratio = contrastRatio([118, 118, 118], WHITE);

      // Then
      expect(ratio).toBeCloseTo(4.54, 2);
    });
  });
});
