import { describe, expect, it } from 'vitest';
import {
  ALEX,
  ALEX_ON_CHART,
  NEWEST,
  OLDEST,
  ROBIN,
  ROBIN_ENTRY,
  ROBIN_ON_CHART,
  ROBIN_TWICE_ON_CHART,
  SAM,
} from '../../../../../shared/__tests__/fixtures.ts';
import type { ChartUser } from '../../../../../shared/api.ts';
import { chartRows, weighInsOn, weightsDrawnIn } from '../chartRows.ts';

const ROBIN_ON_ALEX_DAYS: ChartUser = {
  ...ROBIN_ON_CHART,
  entries: [{ ...ROBIN_ENTRY, date: OLDEST.date }],
  trend: [{ date: OLDEST.date, weightKg: 64.2 }],
};

describe('chart rows', () => {
  describe('chartRows', () => {
    it("should give one row per date with each user's weight", () => {
      // When
      const rows = chartRows([ALEX_ON_CHART, ROBIN_ON_ALEX_DAYS], []);

      // Then
      expect(rows).toEqual([
        {
          date: '2026-12-01',
          time: Date.UTC(2026, 11, 1),
          entries: { 1: OLDEST, 2: { ...ROBIN_ENTRY, date: '2026-12-01' } },
          trends: {},
        },
        { date: '2026-12-08', time: Date.UTC(2026, 11, 8), entries: { 1: NEWEST }, trends: {} },
      ]);
    });

    it('should leave a user out of a row without their entry', () => {
      // When
      const rows = chartRows([ALEX_ON_CHART, ROBIN_ON_CHART], []);

      // Then
      expect(rows.map(({ date, entries }) => [date, Object.keys(entries)])).toEqual([
        ['2026-12-01', ['1']],
        ['2026-12-05', ['2']],
        ['2026-12-08', ['1']],
      ]);
    });

    it('should add the trend of the trend users', () => {
      // When
      const rows = chartRows(
        [ALEX_ON_CHART, ROBIN_TWICE_ON_CHART],
        [ALEX_ON_CHART, ROBIN_TWICE_ON_CHART],
      );

      // Then
      expect(rows.map(({ date, trends }) => [date, trends])).toEqual([
        ['2026-12-01', { 1: 112.8, 2: 64.2 }],
        ['2026-12-05', { 2: 64.4 }],
        ['2026-12-08', { 1: 112.6 }],
      ]);
    });

    it('should leave out the trend of every other user', () => {
      // When
      const rows = chartRows([ALEX_ON_CHART, ROBIN_ON_CHART], [ALEX_ON_CHART]);

      // Then
      expect(rows.map(({ trends }) => trends)).toEqual([{ 1: 112.8 }, {}, { 1: 112.6 }]);
    });

    it('should give a row for a trend point on a date without an entry', () => {
      // Given
      const trendOnly: ChartUser = {
        ...ALEX_ON_CHART,
        trend: [{ date: '2026-12-06', weightKg: 112.5 }],
      };

      // When
      const rows = chartRows([trendOnly], [trendOnly]);

      // Then
      expect(rows.map(({ date }) => date)).toEqual(['2026-12-01', '2026-12-06', '2026-12-08']);
    });

    it('should give no rows when nobody has entries', () => {
      // When / Then
      expect(chartRows([], [])).toEqual([]);
    });
  });

  describe('weightsDrawnIn', () => {
    it('should give the weights and the trend of every row', () => {
      // When
      const weights = weightsDrawnIn(chartRows([ALEX_ON_CHART], [ALEX_ON_CHART]));

      // Then
      expect(weights).toEqual([112.8, 112.8, 112.4, 112.6]);
    });

    it('should give only the weights when nobody has a trend', () => {
      // When
      const weights = weightsDrawnIn(chartRows([ALEX_ON_CHART], []));

      // Then
      expect(weights).toEqual([112.8, 112.4]);
    });
  });

  describe('weighInsOn', () => {
    it('should give every user with an entry that day, in the order of the users', () => {
      // Given
      const [row] = chartRows([ALEX_ON_CHART, ROBIN_ON_ALEX_DAYS], []);

      // When
      const weighIns = row === undefined ? [] : weighInsOn(row, [ROBIN, SAM, ALEX]);

      // Then
      expect(weighIns).toEqual([
        { user: ROBIN, entry: { ...ROBIN_ENTRY, date: '2026-12-01' } },
        { user: ALEX, entry: OLDEST },
      ]);
    });
  });
});
