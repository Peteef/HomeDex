import { describe, expect, it } from 'vitest';
import { filledRecords } from '../filledRecords.ts';

describe('filledRecords', () => {
  it('should leave out the records whose cells are all blank', () => {
    // Given
    const filled = { record: ['2026-12-01', '80'], row: 2 };
    const later = { record: ['', '', 'extra'], row: 6 };

    const records = [
      filled,
      { record: [''], row: 3 },
      { record: ['', ' '], row: 4 },
      { record: ['', '', ''], row: 5 },
      later,
    ];

    // When / Then
    expect(filledRecords(records)).toEqual([filled, later]);
  });
});
