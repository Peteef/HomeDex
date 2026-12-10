import { describe, expect, it } from 'vitest';
import { statsOf } from '../stats.ts';

const date = (text: string) => Temporal.PlainDate.from(text);

const entriesOf = (...pairs: [string, number][]) =>
  pairs.map(([day, tenths]) => ({
    date: date(day),
    tenths,
  }));

const datedOf = (entry: { date: Temporal.PlainDate; tenths: number } | undefined) =>
  entry === undefined ? undefined : [entry.date.toString(), entry.tenths];

describe('statsOf', () => {
  it('should give the change between the first and latest entry', () => {
    // Given
    const entries = entriesOf(['2026-01-02', 1290], ['2026-04-01', 1200], ['2026-07-02', 1106]);

    // When
    const stats = statsOf(entries);

    // Then
    expect(datedOf(stats?.first)).toEqual(['2026-01-02', 1290]);
    expect(datedOf(stats?.latest)).toEqual(['2026-07-02', 1106]);
    expect(stats?.changeTenths).toBe(-184);
    expect(stats?.changePercent).toBeCloseTo(-14.2636, 4);
  });

  it.each([
    [858, 7.25],
    [742, -7.25],
  ])('should give the exact percent when 800 tenths change to %s', (latest, percent) => {
    // Given
    const entries = entriesOf(['2026-06-01', 800], ['2026-06-08', latest]);

    // When / Then
    expect(statsOf(entries)?.changePercent).toBe(percent);
  });

  it('should give an average of −3.0 kg per month for a steady loss of 0.1 kg a day', () => {
    // Given
    const entries = entriesOf(
      ['2026-06-01', 1000],
      ['2026-06-02', 999],
      ['2026-06-05', 996],
      ['2026-06-15', 986],
    );

    // When
    const stats = statsOf(entries);

    // Then
    expect(stats?.averagePerMonthTenths).toBeCloseTo(-30.44, 10);
  });

  it('should give the least-squares slope when the weights wobble', () => {
    // Given
    const entries = entriesOf(['2026-06-01', 1000], ['2026-06-02', 1010], ['2026-06-03', 1002]);

    // When
    const stats = statsOf(entries);

    // Then
    expect(stats?.averagePerMonthTenths).toBeCloseTo(30.44, 10);
  });

  it('should give no average with entries on one date', () => {
    // Given
    const entries = entriesOf(['2026-06-01', 1000]);

    // When
    const stats = statsOf(entries);

    // Then
    expect(stats?.averagePerMonthTenths).toBeNull();
    expect(stats?.changeTenths).toBe(0);
  });

  it('should give no average when two entries share one date', () => {
    // Given
    const entries = entriesOf(['2026-06-01', 1000], ['2026-06-01', 990]);

    // When / Then
    expect(statsOf(entries)?.averagePerMonthTenths).toBeNull();
  });

  it('should pick the earliest date when two lows tie', () => {
    // Given
    const entries = entriesOf(
      ['2026-06-01', 1000],
      ['2026-06-02', 990],
      ['2026-06-03', 995],
      ['2026-06-04', 990],
    );

    // When / Then
    expect(datedOf(statsOf(entries)?.lowest)).toEqual(['2026-06-02', 990]);
  });

  it('should pick the earliest date when two highs tie', () => {
    // Given
    const entries = entriesOf(
      ['2026-06-01', 990],
      ['2026-06-02', 1000],
      ['2026-06-03', 995],
      ['2026-06-04', 1000],
    );

    // When / Then
    expect(datedOf(statsOf(entries)?.highest)).toEqual(['2026-06-02', 1000]);
  });

  it('should give null without entries', () => {
    // When / Then
    expect(statsOf([])).toBeNull();
  });
});
