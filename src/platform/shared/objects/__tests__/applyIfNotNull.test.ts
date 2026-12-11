import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { applyIfNotNull } from '../applyIfNotNull.ts';

const double = (value: number) => value * 2;

describe('applyIfNotNull', () => {
  it('should give null when the value is null', () => {
    // Given
    const fn = vi.fn(double);

    // When
    const result = applyIfNotNull(null, fn);

    // Then
    expect(result).toBeNull();
    expect(fn).not.toHaveBeenCalled();
  });

  it('should apply the function when the value is not null', () => {
    // When
    const result = applyIfNotNull(21, double);

    // Then
    expect(result).toBe(42);
  });

  it('should apply the function when the value is zero', () => {
    // When
    const result = applyIfNotNull(0, (value) => value + 1);

    // Then
    expect(result).toBe(1);
  });

  it('should apply the function when the value is an empty string', () => {
    // When
    const result = applyIfNotNull('', (value) => `[${value}]`);

    // Then
    expect(result).toBe('[]');
  });

  it('should type the result as the function result or null when called', () => {
    // Given
    const value = 21 as number | null;

    // When
    const result = applyIfNotNull(value, String);

    // Then
    expectTypeOf(result).toEqualTypeOf<string | null>();
  });
});
