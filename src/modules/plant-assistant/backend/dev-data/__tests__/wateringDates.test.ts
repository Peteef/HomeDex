import { describe, expect, it } from 'vitest';
import { wateringDates } from '../wateringDates.ts';

const WEEKLY_IN_SUMMER = { summerIntervalDays: 7, winterIntervalDays: 14 };

describe('wateringDates', () => {
  it('should give only the last watering when there are no others', () => {
    // When / Then
    expect(wateringDates(WEEKLY_IN_SUMMER, '2026-11-28', 0)).toEqual(['2026-11-28']);
  });

  it('should space the waterings by the interval plus the days late when in one season', () => {
    // When / Then
    expect(wateringDates(WEEKLY_IN_SUMMER, '2026-11-28', 3)).toEqual([
      '2026-10-14',
      '2026-10-29',
      '2026-11-12',
      '2026-11-28',
    ]);
  });

  it("should use the earlier day's interval when the season changes in between", () => {
    // When / Then
    expect(wateringDates(WEEKLY_IN_SUMMER, '2026-04-05', 1)).toEqual(['2026-03-21', '2026-04-05']);
  });

  it("should take each gap's interval from its own season when the dates cross a season", () => {
    // Given
    const intervals = { summerIntervalDays: 3, winterIntervalDays: 45 };

    // When
    const dates = wateringDates(intervals, '2026-10-10', 6);

    // Then
    expect(dates).toEqual([
      '2026-09-11',
      '2026-09-15',
      '2026-09-18',
      '2026-09-23',
      '2026-09-26',
      '2026-09-29',
      '2026-10-10',
    ]);
  });
});
