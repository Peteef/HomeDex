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

  it('should give the function the non-null type when the value may be null', () => {
    // Given
    const value = 21 as number | null;

    // When / Then
    applyIfNotNull(value, (given) => expectTypeOf(given).toEqualTypeOf<number>());
  });

  it('should refuse a value that may be undefined when called', () => {
    // Given
    const value = 21 as number | undefined;

    // When / Then
    // @ts-expect-error an optional value is not a nullable one
    applyIfNotNull(value, double);
  });
});
