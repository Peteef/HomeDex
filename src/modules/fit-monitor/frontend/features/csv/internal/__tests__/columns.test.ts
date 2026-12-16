import { describe, expect, it } from 'vitest';
import { findColumns } from '../columns.ts';

describe('findColumns', () => {
  it('should find the columns in any case and order', () => {
    // When / Then
    expect(findColumns([' Note ', 'calories', 'WEIGHT', 'Date'])).toEqual({
      date: 3,
      weight: 2,
      note: 0,
    });
  });

  it('should give no note column when there is none', () => {
    // When / Then
    expect(findColumns(['date', 'weight'])?.note).toBe(-1);
  });

  it.each([[['date', 'note']], [['weight']], [[]]])(
    'should find nothing without a date and a weight column in %j',
    (header) => {
      // When / Then
      expect(findColumns(header)).toBeNull();
    },
  );
});
