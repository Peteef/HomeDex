import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type Rgb = [number, number, number];
export type ThemePalette = ReadonlyMap<string, string>;

const STYLESHEET = readFileSync(resolve(import.meta.dirname, '../index.css'), 'utf8');
const DAY_THEME = 'day';
const HEX_COLOUR = /^#[\da-f]{6}$/i;
const RGB_WITH_ALPHA = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/;

const block = (selector: string): string => {
  const start = STYLESHEET.indexOf(`${selector} {`);

  if (start === -1) {
    throw new Error(`Missing block ${selector}`);
  }

  return STYLESHEET.slice(start, STYLESHEET.indexOf('\n}', start));
};

const colourTokens = (css: string): ThemePalette =>
  new Map(
    [...css.matchAll(/--color-([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      name ?? '',
      (value ?? '').trim(),
    ]),
  );

export const DAY_PALETTE = colourTokens(block('@theme'));

const otherThemePalettes = (): [string, ThemePalette][] =>
  [...STYLESHEET.matchAll(/:root\[data-theme='([\w-]+)'\]/g)].map(([selector, name]) => [
    name ?? '',
    new Map([...DAY_PALETTE, ...colourTokens(block(selector))]),
  ]);

export const THEME_PALETTES: readonly (readonly [string, ThemePalette])[] = [
  [DAY_THEME, DAY_PALETTE],
  ...otherThemePalettes(),
];

export const tokenValue = (palette: ThemePalette, token: string): string => {
  const value = palette.get(token);

  if (value === undefined) {
    throw new Error(`Missing token ${token}`);
  }

  return value;
};

export const tokenColour = (palette: ThemePalette, token: string): Rgb => {
  const hex = tokenValue(palette, token);

  if (!HEX_COLOUR.test(hex)) {
    throw new Error(`Token ${token} is not a hex colour`);
  }

  return [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as Rgb;
};

export const colourOver = (colour: Rgb, alpha: number, background: Rgb): Rgb =>
  background.map((under, i) => Math.round((colour[i] ?? 0) * alpha + under * (1 - alpha))) as Rgb;

export const tokenOver = (palette: ThemePalette, token: string, background: Rgb): Rgb => {
  const match = RGB_WITH_ALPHA.exec(tokenValue(palette, token));

  if (!match) {
    throw new Error(`Token ${token} is not an rgb() with alpha`);
  }

  const colour = [match[1], match[2], match[3]].map(Number) as Rgb;
  return colourOver(colour, Number(match[4]), background);
};

const linearChannel = (value: number): number => {
  const unit = value / 255;
  return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
};

const relativeLuminance = ([r, g, b]: Rgb): number =>
  0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b);

export const contrastRatio = (first: Rgb, second: Rgb): number => {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].toSorted(
    (a, b) => b - a,
  );

  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
};
