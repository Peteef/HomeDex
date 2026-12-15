import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { changeColour } from '../changeColour.ts';

const MIN_TEXT_CONTRAST = 4.5;
const CSS = readFileSync(resolve(process.cwd(), 'src/platform/frontend/index.css'), 'utf8');

type Rgb = [number, number, number];
type Palette = Map<string, string>;

const block = (selector: string): string => {
  const start = CSS.indexOf(`${selector} {`);
  return CSS.slice(start, CSS.indexOf('\n}', start));
};

const colourTokens = (css: string): Palette =>
  new Map(
    [...css.matchAll(/--color-([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      name ?? '',
      (value ?? '').trim(),
    ]),
  );

const DAY = colourTokens(block('@theme'));

const OTHER_THEMES = [...CSS.matchAll(/:root\[data-theme='([\w-]+)'\]/g)].map(
  ([selector, name]): [string, Palette] => [
    name ?? '',
    new Map([...DAY, ...colourTokens(block(selector))]),
  ],
);

const THEMES: [string, Palette][] = [['day', DAY], ...OTHER_THEMES];

const tokenValue = (palette: Palette, name: string): string => {
  const value = palette.get(name);

  if (value === undefined) {
    throw new Error(`Missing token ${name}`);
  }

  return value;
};

const solid = (palette: Palette, name: string): Rgb =>
  [1, 3, 5].map((i) => Number.parseInt(tokenValue(palette, name).slice(i, i + 2), 16)) as Rgb;

const translucent = (palette: Palette, name: string): [Rgb, number] => {
  const match = /rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)/.exec(tokenValue(palette, name));

  if (!match) {
    throw new Error(`Token ${name} is not an rgb() with alpha`);
  }

  return [[match[1], match[2], match[3]].map(Number) as Rgb, Number(match[4])];
};

const over = ([foreground, alpha]: [Rgb, number], background: Rgb): Rgb =>
  background.map((under, i) => (foreground[i] ?? 0) * alpha + under * (1 - alpha)) as Rgb;

const toLinear = (value: number): number => {
  const unit = value / 255;
  return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
};

const fromLinear = (unit: number): number => {
  const encoded = unit <= 0.0031308 ? 12.92 * unit : 1.055 * unit ** (1 / 2.4) - 0.055;
  return Math.min(255, Math.max(0, 255 * encoded));
};

const luminance = ([r, g, b]: Rgb): number =>
  0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

const contrast = (a: Rgb, b: Rgb): number => {
  const [light, dark] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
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

const rendered = (palette: Palette, colour: string): Rgb => {
  const token = TOKEN.exec(colour);

  if (token) {
    return solid(palette, token[1] ?? '');
  }

  const mix = MIX.exec(colour);

  if (!mix) {
    throw new Error(`Unexpected colour ${colour}`);
  }

  return mixInOklab(
    solid(palette, mix[1] ?? ''),
    Number(mix[2]) / 100,
    solid(palette, mix[3] ?? ''),
  );
};

const TENTHS_FROM_MINUS_TO_PLUS_THREE_KG = Array.from({ length: 61 }, (_, i) => (i - 30) / 10);
const CHANGES = [null, ...TENTHS_FROM_MINUS_TO_PLUS_THREE_KG];

const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];
const PHONE_ROW_SURFACE_ALPHA = 0.8;

const backgrounds = (palette: Palette): [string, Rgb][] => {
  const glass = translucent(palette, 'dex-glass');
  const surface = solid(palette, 'dex-surface');
  const panelOverDark = over(glass, BLACK);
  const panelOverBright = over(glass, WHITE);

  return [
    ['the panel over a dark scene', panelOverDark],
    ['the panel over a bright scene', panelOverBright],
    ['a phone row over a dark scene', over([surface, PHONE_ROW_SURFACE_ALPHA], panelOverDark)],
    ['a phone row over a bright scene', over([surface, PHONE_ROW_SURFACE_ALPHA], panelOverBright)],
    ['the surface of the tooltip and of a hovered row', surface],
  ];
};

describe.each(THEMES)('changeColour in the %s theme', (_theme, palette) => {
  it.each(backgrounds(palette))(
    'should keep every change at least 4.5:1 on %s',
    (_background, background) => {
      // When
      const lowest = Math.min(
        ...CHANGES.map((changeKg) =>
          contrast(rendered(palette, changeColour(changeKg)), background),
        ),
      );

      // Then
      expect(lowest).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    },
  );
});
