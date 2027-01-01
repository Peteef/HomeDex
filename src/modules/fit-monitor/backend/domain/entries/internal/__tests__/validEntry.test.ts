import { describe, expect, it } from 'vitest';
import { EntryError } from '../../errors.ts';
import { validEntry } from '../validEntry.ts';

const ALEX = 1;
const TODAY = '2026-06-08';

describe('validEntry', () => {
  it('should give the entry in tenths with a trimmed note', () => {
    // When / Then
    expect(validEntry(ALEX, '2026-06-01', { weightKg: 127.7, note: ' Leg day ' }, TODAY)).toEqual({
      accountId: ALEX,
      entryOn: '2026-06-01',
      weightTenths: 1277,
      note: 'Leg day',
    });
  });

  it('should accept today', () => {
    // When / Then
    expect(validEntry(ALEX, TODAY, { weightKg: 80, note: null }, TODAY).entryOn).toBe(TODAY);
  });

  it.each(['2026-02-30', '2026-6-1', 'today'])('should refuse the date %j', (date) => {
    // When / Then
    expect(() => validEntry(ALEX, date, { weightKg: 80, note: null }, TODAY)).toThrow(
      new EntryError('invalid', 'The date is not a calendar date as YYYY-MM-DD'),
    );
  });

  it('should refuse a date after today', () => {
    // When / Then
    expect(() => validEntry(ALEX, '2026-06-09', { weightKg: 80, note: null }, TODAY)).toThrow(
      new EntryError('invalid', 'The date is after today'),
    );
  });

  it.each([
    { weightKg: 300.1, note: null },
    { weightKg: 80, note: 'a'.repeat(201) },
  ])('should refuse the weight or note in %j', (input) => {
    // When / Then
    expect(() => validEntry(ALEX, '2026-06-01', input, TODAY)).toThrow(
      new EntryError('invalid', 'The weight or the note is not valid'),
    );
  });
});
