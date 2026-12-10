import { describe, expect, it } from 'vitest';
import { readAddWeight } from '../readAddWeight.ts';

const TODAY = '2026-12-08';

describe('readAddWeight', () => {
  it('should give the entry when every value is valid', () => {
    // When / Then
    expect(
      readAddWeight({ date: '2026-12-08', weight: '112,4', note: ' Morning ' }, TODAY),
    ).toEqual({ entry: { date: '2026-12-08', weightKg: 112.4, note: 'Morning' } });
  });

  it('should give dateInvalid when the date is not a calendar date', () => {
    // When / Then
    expect(readAddWeight({ date: '2026-02-30', weight: '80', note: '' }, TODAY)).toEqual({
      errors: { date: 'dateInvalid' },
    });
  });

  it('should give dateInvalid when the date is empty', () => {
    // When / Then
    expect(readAddWeight({ date: '', weight: '80', note: '' }, TODAY)).toEqual({
      errors: { date: 'dateInvalid' },
    });
  });

  it('should give dateInFuture when the date is after today', () => {
    // When / Then
    expect(readAddWeight({ date: '2026-12-09', weight: '80', note: '' }, TODAY)).toEqual({
      errors: { date: 'dateInFuture' },
    });
  });

  it('should leave a date after today to the server when today is unknown', () => {
    // When / Then
    expect(readAddWeight({ date: '2026-12-09', weight: '80', note: '' }, null)).toEqual({
      entry: { date: '2026-12-09', weightKg: 80, note: null },
    });
  });

  it('should give the errors of every invalid field', () => {
    // When / Then
    expect(readAddWeight({ date: '', weight: '300.1', note: 'a'.repeat(201) }, TODAY)).toEqual({
      errors: { date: 'dateInvalid', weight: 'weightOutOfRange', note: 'noteTooLong' },
    });
  });
});
