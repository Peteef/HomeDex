import { describe, expect, it } from 'vitest';
import { trendOf } from '../trend.ts';

const date = (text: string) => Temporal.PlainDate.from(text);

const entriesOf = (...pairs: [string, number][]) =>
  pairs.map(([day, tenths]) => ({
    date: date(day),
    tenths,
  }));

const pointsOf = (points: ReturnType<typeof trendOf>) =>
  points.map(({ date: day, tenths }) => [day.toString(), tenths]);

describe('trendOf', () => {
  it('should average the entries of the last 14 days', () => {
    // Given
    const entries = entriesOf(['2026-12-01', 1000], ['2026-12-08', 990]);

    // When
    const trend = trendOf(entries, date('2026-12-01'), date('2026-12-08'));

    // Then
    expect(pointsOf(trend)).toEqual([
      ['2026-12-01', 1000],
      ['2026-12-08', 995],
    ]);
  });

  it('should use entries before the period start', () => {
    // Given
    const entries = entriesOf(['2026-11-30', 1000], ['2026-12-02', 980]);

    // When
    const trend = trendOf(entries, date('2026-12-01'), date('2026-12-08'));

    // Then
    expect(pointsOf(trend)).toEqual([['2026-12-02', 990]]);
  });

  it('should give one point per entry date in the period', () => {
    // Given
    const entries = entriesOf(
      ['2026-11-20', 1000],
      ['2026-12-01', 1000],
      ['2026-12-03', 1000],
      ['2026-12-08', 1000],
      ['2026-12-09', 1000],
    );

    // When
    const trend = trendOf(entries, date('2026-12-01'), date('2026-12-08'));

    // Then
    expect(trend.map(({ date: day }) => day.toString())).toEqual([
      '2026-12-01',
      '2026-12-03',
      '2026-12-08',
    ]);
  });

  it('should leave out entries older than 13 days', () => {
    // Given
    const entries = entriesOf(['2026-11-24', 1100], ['2026-11-25', 1000], ['2026-12-08', 980]);

    // When
    const trend = trendOf(entries, date('2026-12-08'), date('2026-12-08'));

    // Then
    expect(pointsOf(trend)).toEqual([['2026-12-08', 990]]);
  });

  it('should average all 14 entries when the user weighs every day', () => {
    // Given
    const days = Array.from({ length: 20 }, (_, index): [string, number] => [
      date('2026-12-01').add({ days: index }).toString(),
      1000 + index,
    ]);

    const entries = entriesOf(...days);

    // When
    const trend = trendOf(entries, date('2026-12-20'), date('2026-12-20'));

    // Then
    expect(pointsOf(trend)).toEqual([['2026-12-20', 1012.5]]);
  });

  it('should give no points when the period has no entries', () => {
    // Given
    const entries = entriesOf(['2026-11-30', 1000]);

    // When / Then
    expect(trendOf(entries, date('2026-12-01'), date('2026-12-08'))).toEqual([]);
  });
});
