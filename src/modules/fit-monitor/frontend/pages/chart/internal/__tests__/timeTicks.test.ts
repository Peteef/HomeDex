import { describe, expect, it } from 'vitest';
import { timeTicks } from '../timeTicks.ts';

const datesOf = (times: number[]) => times.map((time) => new Date(time).toISOString().slice(0, 10));

describe('timeTicks', () => {
  it('should give every day from the start to the end of a period in days', () => {
    // When
    const { unit, times } = timeTicks({ key: '1M', from: '2026-02-26', to: '2026-03-02' });

    // Then
    expect(unit).toBe('day');

    expect(datesOf(times)).toEqual([
      '2026-02-26',
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
      '2026-03-02',
    ]);
  });

  it('should give days for six months', () => {
    // When
    const { unit, times } = timeTicks({ key: '6M', from: '2026-06-08', to: '2026-12-08' });

    // Then
    expect(unit).toBe('day');
    expect(times).toHaveLength(184);
  });

  it('should give the first day of every month in a year', () => {
    // When
    const { unit, times } = timeTicks({ key: '1Y', from: '2025-12-08', to: '2026-12-08' });

    // Then
    expect(unit).toBe('month');

    expect(datesOf(times)).toEqual([
      '2026-01-01',
      '2026-02-01',
      '2026-03-01',
      '2026-04-01',
      '2026-05-01',
      '2026-06-01',
      '2026-07-01',
      '2026-08-01',
      '2026-09-01',
      '2026-10-01',
      '2026-11-01',
      '2026-12-01',
    ]);
  });

  it('should include the month that starts on the first or the last day', () => {
    // When
    const { unit, times } = timeTicks({ key: 'All', from: '2026-08-01', to: '2026-12-01' });

    // Then
    expect(unit).toBe('month');

    expect(datesOf(times)).toEqual([
      '2026-08-01',
      '2026-09-01',
      '2026-10-01',
      '2026-11-01',
      '2026-12-01',
    ]);
  });

  it('should give days for All when it has fewer than five month starts', () => {
    // When
    const { unit, times } = timeTicks({ key: 'All', from: '2026-08-02', to: '2026-12-15' });

    // Then
    expect(unit).toBe('day');
    expect(times).toHaveLength(136);
  });

  it('should give the one day of a period of a single day', () => {
    // When
    const { unit, times } = timeTicks({ key: 'All', from: '2026-12-08', to: '2026-12-08' });

    // Then
    expect(unit).toBe('day');
    expect(datesOf(times)).toEqual(['2026-12-08']);
  });
});
