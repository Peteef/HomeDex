import { describe, expect, it } from 'vitest';
import { seriesColour } from '../seriesColours.ts';

describe('seriesColour', () => {
  it('should give the theme token of each of the six series colours', () => {
    // When
    const colours = [1, 2, 3, 4, 5, 6].map(seriesColour);

    // Then
    expect(colours).toEqual([
      'var(--color-dex-series-1)',
      'var(--color-dex-series-2)',
      'var(--color-dex-series-3)',
      'var(--color-dex-series-4)',
      'var(--color-dex-series-5)',
      'var(--color-dex-series-6)',
    ]);
  });

  it('should give the first series colour when the colour is not one of the six', () => {
    // When / Then
    expect(seriesColour(7)).toBe('var(--color-dex-series-1)');
  });
});
