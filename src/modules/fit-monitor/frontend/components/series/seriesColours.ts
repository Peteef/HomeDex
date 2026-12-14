const SERIES_COLOURS = [
  'var(--color-dex-series-1)',
  'var(--color-dex-series-2)',
  'var(--color-dex-series-3)',
  'var(--color-dex-series-4)',
  'var(--color-dex-series-5)',
  'var(--color-dex-series-6)',
] as const;

const [FIRST_SERIES_COLOUR] = SERIES_COLOURS;

export const seriesColour = (colour: number): string =>
  SERIES_COLOURS[colour - 1] ?? FIRST_SERIES_COLOUR;

export const trendColour = (colour: number): string =>
  `color-mix(in srgb, ${seriesColour(colour)} 50%, var(--color-dex-ink))`;
