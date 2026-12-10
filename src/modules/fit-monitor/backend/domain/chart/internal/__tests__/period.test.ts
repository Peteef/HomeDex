import { describe, expect, it } from 'vitest';
import { isWithin, periodRange } from '../period.ts';

const date = (text: string) => Temporal.PlainDate.from(text);

const rangeOf = (...args: Parameters<typeof periodRange>) => {
  const { from, to } = periodRange(...args);
  return {
    from: from.toString(),
    to: to.toString(),
  };
};

describe('period', () => {
  describe('periodRange', () => {
    it('should start one month back when the period is 1M', () => {
      // When / Then
      expect(rangeOf('1M', date('2026-06-08'), null)).toEqual({
        from: '2026-05-08',
        to: '2026-06-08',
      });
    });

    it.each([
      ['3M', '2026-03-08'],
      ['6M', '2025-12-08'],
      ['1Y', '2025-06-08'],
    ] as const)('should start the right months back when the period is %s', (period, from) => {
      // When / Then
      expect(rangeOf(period, date('2026-06-08'), date('2020-01-01'))).toEqual({
        from,
        to: '2026-06-08',
      });
    });

    it('should handle 31 March minus one month', () => {
      // When / Then
      expect(rangeOf('1M', date('2026-03-31'), null)).toEqual({
        from: '2026-02-28',
        to: '2026-03-31',
      });
    });

    it('should start on 28 February when 1Y ends on a leap day', () => {
      // When / Then
      expect(rangeOf('1Y', date('2028-02-29'), null)).toEqual({
        from: '2027-02-28',
        to: '2028-02-29',
      });
    });

    it('should start on 29 February when 1M ends on 31 March of a leap year', () => {
      // When / Then
      expect(rangeOf('1M', date('2028-03-31'), null)).toEqual({
        from: '2028-02-29',
        to: '2028-03-31',
      });
    });

    it('should start at the earliest entry when the period is All', () => {
      // When / Then
      expect(rangeOf('All', date('2026-06-08'), date('2024-02-14'))).toEqual({
        from: '2024-02-14',
        to: '2026-06-08',
      });
    });

    it('should start and end today when All has no entries', () => {
      // When / Then
      expect(rangeOf('All', date('2026-06-08'), null)).toEqual({
        from: '2026-06-08',
        to: '2026-06-08',
      });
    });

    it('should start and end today when All has only entries after today', () => {
      // When / Then
      expect(rangeOf('All', date('2026-06-08'), date('2026-06-10'))).toEqual({
        from: '2026-06-08',
        to: '2026-06-08',
      });
    });
  });

  describe('isWithin', () => {
    it.each(['2026-05-08', '2026-05-20', '2026-06-08'])(
      'should include %s when the range is 8 May to 8 June',
      (day) => {
        // When / Then
        expect(isWithin(date(day), date('2026-05-08'), date('2026-06-08'))).toBe(true);
      },
    );

    it.each(['2026-05-07', '2026-06-09'])(
      'should leave out %s when the range is 8 May to 8 June',
      (day) => {
        // When / Then
        expect(isWithin(date(day), date('2026-05-08'), date('2026-06-08'))).toBe(false);
      },
    );
  });
});
