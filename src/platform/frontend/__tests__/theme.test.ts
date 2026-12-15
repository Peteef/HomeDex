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

const MIN_TEXT_CONTRAST = 4.5;
const MIN_BORDER_CONTRAST = 3;

const OTHER_THEMES = THEME_PALETTES.filter(([, palette]) => palette !== DAY_PALETTE);

const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];
const STATUS_TEXT = ['dex-red-text', 'dex-amber-text', 'dex-green-text', 'dex-blue-text'];
const PANEL_TEXT = ['dex-ink', 'dex-ink-muted', ...STATUS_TEXT];

const SERIES = [
  'dex-series-1',
  'dex-series-2',
  'dex-series-3',
  'dex-series-4',
  'dex-series-5',
  'dex-series-6',
];

const STATUS_PILLS = [
  ['dex-red-text', 'dex-red-soft'],
  ['dex-amber-text', 'dex-amber-soft'],
  ['dex-green-text', 'dex-green-soft'],
  ['dex-blue-text', 'dex-blue-soft'],
];

describe.each(THEME_PALETTES)('%s theme tokens', (_theme, palette) => {
  describe.each([
    ['dark', BLACK],
    ['bright', WHITE],
  ] as const)('the glass panel over a %s scene', (_scene, background) => {
    const panel = tokenOver(palette, 'dex-glass', background);

    it.each(PANEL_TEXT)('should keep %s at least 4.5:1', (token) => {
      // When
      const ratio = contrastRatio(tokenColour(palette, token), panel);

      // Then
      expect(ratio).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    });

    it('should keep text on a tile card at least 4.5:1', () => {
      // Given
      const card = tokenOver(palette, 'dex-card', panel);

      // When
      const ratios = ['dex-ink', 'dex-ink-muted', ...STATUS_TEXT].map((token) =>
        contrastRatio(tokenColour(palette, token), card),
      );

      // Then
      for (const ratio of ratios) {
        expect(ratio).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      }
    });

    it.each(PANEL_TEXT)('should keep %s at least 4.5:1 on a half-clear surface', (token) => {
      // Given
      const surface = colourOver(tokenColour(palette, 'dex-surface'), 0.5, panel);

      // When
      const ratio = contrastRatio(tokenColour(palette, token), surface);

      // Then
      expect(ratio).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    });

    it('should keep the input border at least 3:1 against the panel', () => {
      // When
      const ratio = contrastRatio(tokenColour(palette, 'dex-field-border'), panel);

      // Then
      expect(ratio).toBeGreaterThanOrEqual(MIN_BORDER_CONTRAST);
    });

    it.each(SERIES)('should keep %s at least 3:1 against the panel', (token) => {
      // When
      const ratio = contrastRatio(tokenColour(palette, token), panel);

      // Then
      expect(ratio).toBeGreaterThanOrEqual(MIN_BORDER_CONTRAST);
    });

    it.each(SERIES)('should keep %s at least 3:1 on a tile card', (token) => {
      // Given
      const card = tokenOver(palette, 'dex-card', panel);

      // When
      const ratio = contrastRatio(tokenColour(palette, token), card);

      // Then
      expect(ratio).toBeGreaterThanOrEqual(MIN_BORDER_CONTRAST);
    });
  });

  it.each(PANEL_TEXT)('should keep %s at least 4.5:1 in a dialog', (token) => {
    // When
    const ratio = contrastRatio(tokenColour(palette, token), tokenColour(palette, 'dex-paper'));

    // Then
    expect(ratio).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it.each(['dex-ink', 'dex-ink-muted', ...STATUS_TEXT])(
    'should keep %s at least 4.5:1 on a surface',
    (token) => {
      // When
      const ratio = contrastRatio(tokenColour(palette, token), tokenColour(palette, 'dex-surface'));

      // Then
      expect(ratio).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    },
  );

  it.each(STATUS_PILLS)('should keep %s at least 4.5:1 on %s', (text, background) => {
    // When
    const ratio = contrastRatio(tokenColour(palette, text), tokenColour(palette, background));

    // Then
    expect(ratio).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it('should keep white text on the primary button at least 4.5:1', () => {
    // When
    const ratio = contrastRatio(WHITE, tokenColour(palette, 'dex-red'));

    // Then
    expect(ratio).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it('should keep white text on the hovered button at least 4.5:1', () => {
    // When
    const ratio = contrastRatio(WHITE, tokenColour(palette, 'dex-red-deep'));

    // Then
    expect(ratio).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it.each(SERIES)('should keep %s at least 3:1 on dex-paper', (token) => {
    // When
    const ratio = contrastRatio(tokenColour(palette, token), tokenColour(palette, 'dex-paper'));

    // Then
    expect(ratio).toBeGreaterThanOrEqual(MIN_BORDER_CONTRAST);
  });

  it.each(SERIES)('should keep %s at least 3:1 on dex-surface', (token) => {
    // When
    const ratio = contrastRatio(tokenColour(palette, token), tokenColour(palette, 'dex-surface'));

    // Then
    expect(ratio).toBeGreaterThanOrEqual(MIN_BORDER_CONTRAST);
  });

  it('should give each series a different colour when compared within the theme', () => {
    // When
    const values = new Set(SERIES.map((token) => tokenValue(palette, token)));

    // Then
    expect(values.size).toBe(6);
  });

  it('should keep the input border at least 3:1 against a dialog', () => {
    // When
    const ratio = contrastRatio(
      tokenColour(palette, 'dex-field-border'),
      tokenColour(palette, 'dex-paper'),
    );

    // Then
    expect(ratio).toBeGreaterThanOrEqual(MIN_BORDER_CONTRAST);
  });
});

describe('themes', () => {
  it('should find every theme in the stylesheet', () => {
    // When / Then
    expect(THEME_PALETTES.map(([name]) => name)).toEqual(['day', 'night']);
  });
});

describe('panel glass', () => {
  const opacity = (palette: ThemePalette): string | undefined =>
    /\/ ([\d.]+)\)/.exec(tokenValue(palette, 'dex-glass'))?.[1];

  it.each(OTHER_THEMES)('should be as see-through in the %s theme as by day', (_name, palette) => {
    // When / Then
    expect(opacity(palette)).toBe(opacity(DAY_PALETTE));
  });
});
