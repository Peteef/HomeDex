import { describe, expect, it } from 'vitest';
import { firstTimeOfEachLabel } from '../axisTicks.ts';

const monthOf = (time: number): string => String(new Date(time).getUTCMonth());

describe('firstTimeOfEachLabel', () => {
  it('should keep the earliest time of each label, oldest first', () => {
    // Given
    const times = [
      Date.UTC(2026, 9, 5),
      Date.UTC(2026, 9, 20),
      Date.UTC(2026, 10, 2),
      Date.UTC(2026, 10, 30),
      Date.UTC(2026, 11, 8),
    ];

    // When
    const ticks = firstTimeOfEachLabel(times, monthOf);

    // Then
    expect(ticks).toEqual([Date.UTC(2026, 9, 5), Date.UTC(2026, 10, 2), Date.UTC(2026, 11, 8)]);
  });

  it('should keep every time when each has its own label', () => {
    // Given
    const times = [Date.UTC(2026, 11, 1), Date.UTC(2026, 11, 8)];

    // When / Then
    expect(firstTimeOfEachLabel(times, String)).toEqual(times);
  });
});
