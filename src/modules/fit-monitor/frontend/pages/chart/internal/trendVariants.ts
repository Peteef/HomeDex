import { includeIf } from '#platform/shared';

const ABOVE_THE_DOTS = 700;
const DASHES = '6 4';
const ROUND_DOTS = '0.1 5';

const styleOf: Record<string, (colour: string) => object> = {
  a: (stroke) => ({
    stroke,
    strokeWidth: 1.5,
    strokeDasharray: DASHES,
  }),
  b: (stroke) => ({
    stroke,
    strokeWidth: 2,
    strokeDasharray: ROUND_DOTS,
    strokeLinecap: 'round',
  }),
  c: (colour) => ({
    stroke: `color-mix(in srgb, ${colour} 55%, var(--color-dex-paper))`,
    strokeWidth: 1.5,
    strokeDasharray: 'none',
  }),
  d: () => ({
    stroke: 'var(--color-dex-ink-muted)',
    strokeWidth: 1.5,
    strokeDasharray: DASHES,
  }),
  e: (colour) => ({
    stroke: `color-mix(in srgb, ${colour} 50%, var(--color-dex-ink))`,
    strokeWidth: 1.5,
    strokeDasharray: DASHES,
  }),
};

const parameter = (name: string): string =>
  new URLSearchParams(window.location.search).get(name) ?? '';

export const trendVariantProps = (colour: string): object => {
  const style = styleOf[parameter('trend')];
  return style === undefined ? {} : { ...style(colour), zIndex: ABOVE_THE_DOTS };
};

export const weightVariantProps = (): object =>
  includeIf(parameter('dots') === 'off', { dot: false });
