import {
  colourOver,
  contrastRatio,
  THEME_PALETTES,
  tokenColour,
  tokenOver,
} from '#platform/frontend/testing';
import type { Rgb, ThemePalette } from '#platform/frontend/testing';
import { describe, expect, it } from 'vitest';
import { changeColour } from '../changeColour.ts';

const MIN_TEXT_CONTRAST = 4.5;

const toLinear = (value: number): number => {
  const unit = value / 255;
  return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
};

const fromLinear = (unit: number): number => {
  const encoded = unit <= 0.0031308 ? 12.92 * unit : 1.055 * unit ** (1 / 2.4) - 0.055;
  return Math.round(Math.min(255, Math.max(0, 255 * encoded)));
};

const toOklab = (rgb: Rgb): Rgb => {
  const [r, g, b] = rgb.map(toLinear) as Rgb;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

const fromOklab = ([lightness, a, b]: Rgb): Rgb => {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;

  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(fromLinear) as Rgb;
};

const mixInOklab = (first: Rgb, share: number, second: Rgb): Rgb => {
  const [from, to] = [toOklab(first), toOklab(second)];
  return fromOklab(from.map((value, i) => value * share + (to[i] ?? 0) * (1 - share)) as Rgb);
};

const TOKEN = /^var\(--color-([\w-]+)\)$/;
const MIX = /^color-mix\(in oklab, var\(--color-([\w-]+)\) (\d+)%, var\(--color-([\w-]+)\)\)$/;

const rendered = (palette: ThemePalette, colour: string): Rgb => {
  const token = TOKEN.exec(colour);

  if (token) {
    return tokenColour(palette, token[1] ?? '');
  }

  const mix = MIX.exec(colour);

  if (!mix) {
    throw new Error(`Unexpected colour ${colour}`);
  }

  return mixInOklab(
    tokenColour(palette, mix[1] ?? ''),
    Number(mix[2]) / 100,
    tokenColour(palette, mix[3] ?? ''),
  );
};

const TENTHS_FROM_MINUS_TO_PLUS_THREE_KG = Array.from({ length: 61 }, (_, i) => (i - 30) / 10);
const CHANGES = [null, ...TENTHS_FROM_MINUS_TO_PLUS_THREE_KG];

const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];
const PHONE_ROW_SURFACE_ALPHA = 0.8;

const backgrounds = (palette: ThemePalette): [string, Rgb][] => {
  const surface = tokenColour(palette, 'dex-surface');
  const panelOverDark = tokenOver(palette, 'dex-glass', BLACK);
  const panelOverBright = tokenOver(palette, 'dex-glass', WHITE);

  return [
    ['the panel over a dark scene', panelOverDark],
    ['the panel over a bright scene', panelOverBright],
    ['a phone row over a dark scene', colourOver(surface, PHONE_ROW_SURFACE_ALPHA, panelOverDark)],
    [
      'a phone row over a bright scene',
      colourOver(surface, PHONE_ROW_SURFACE_ALPHA, panelOverBright),
    ],
    ['the surface of the tooltip and of a hovered row', surface],
  ];
};

describe.each(THEME_PALETTES)('changeColour in the %s theme', (_theme, palette) => {
  it.each(backgrounds(palette))(
    'should keep every change at least 4.5:1 on %s',
    (_background, background) => {
      // When
      const lowest = Math.min(
        ...CHANGES.map((changeKg) =>
          contrastRatio(rendered(palette, changeColour(changeKg)), background),
        ),
      );

      // Then
      expect(lowest).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    },
  );
});
