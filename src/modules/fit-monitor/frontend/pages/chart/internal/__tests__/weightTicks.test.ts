import { describe, expect, it } from 'vitest';
import { weightTicks } from '../weightTicks.ts';

describe('weightTicks', () => {
  it('should give round tens when the users are far apart', () => {
    // When / Then
    expect(weightTicks([67.4, 72.1, 100.9])).toEqual([60, 70, 80, 90, 100, 110]);
  });

  it('should give half kilograms when the weights are within 2 kg', () => {
    // When / Then
    expect(weightTicks([81.9, 80.1, 80.6])).toEqual([80, 80.5, 81, 81.5, 82]);
  });

  it('should give whole kilograms when the weights are a few kilograms apart', () => {
    // When / Then
    expect(weightTicks([95.2, 98.4])).toEqual([95, 96, 97, 98, 99]);
  });

  it.each([
    [2, [70.5, 78.2], [70, 72, 74, 76, 78, 80]],
    [5, [70.5, 88.2], [70, 75, 80, 85, 90]],
    [20, [61, 139], [60, 80, 100, 120, 140]],
    [25, [50.8, 141.8], [50, 75, 100, 125, 150]],
    [50, [20.5, 240], [0, 50, 100, 150, 200, 250]],
  ])(
    'should step by %i kg when smaller steps need more than six values',
    (_step, weights, ticks) => {
      // When / Then
      expect(weightTicks(weights)).toEqual(ticks);
    },
  );

  it('should leave room on both sides of a single weight', () => {
    // When / Then
    expect(weightTicks([112])).toEqual([111, 111.5, 112, 112.5, 113]);
  });

  it('should leave room on both sides of weights that are all equal', () => {
    // When / Then
    expect(weightTicks([112.4, 112.4])).toEqual([111, 111.5, 112, 112.5, 113, 113.5]);
  });

  it('should start and end on the weights when they are round', () => {
    // When / Then
    expect(weightTicks([60, 100])).toEqual([60, 70, 80, 90, 100]);
  });

  it('should cover the lightest and the heaviest weight allowed', () => {
    // When / Then
    expect(weightTicks([20, 300])).toEqual([0, 100, 200, 300]);
  });

  it('should never cut a weight off or give more than six values', () => {
    // Given
    const lowest = 60.3;
    const highests = Array.from({ length: 240 }, (_, index) => lowest + index);

    for (const highest of highests) {
      // When
      const ticks = weightTicks([lowest, highest]);

      // Then
      expect(ticks.at(0)).toBeLessThanOrEqual(lowest);
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(highest);
      expect(ticks.length).toBeLessThanOrEqual(6);
    }
  });
});
