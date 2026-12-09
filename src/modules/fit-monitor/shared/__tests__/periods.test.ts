import { describe, expect, it } from 'vitest';
import { isPeriod } from '../periods.ts';

describe('isPeriod', () => {
  it('should accept every period', () => {
    // When
    const accepted = ['1M', '3M', '6M', '1Y', 'All'].filter(isPeriod);

    // Then
    expect(accepted).toEqual(['1M', '3M', '6M', '1Y', 'All']);
  });

  it('should reject anything else', () => {
    // When
    const accepted = ['', '2M', '1m', 'all', '3M '].filter(isPeriod);

    // Then
    expect(accepted).toEqual([]);
  });
});
