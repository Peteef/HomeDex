import { describe, expect, it } from 'vitest';
import { ChartError, invalidChart } from '../errors.ts';

describe('chart errors', () => {
  it('should build an invalid chart error with its message', () => {
    // When
    const error = invalidChart('The period is not one of 1M, 3M, 6M, 1Y, All');

    // Then
    expect(error).toBeInstanceOf(ChartError);

    expect(error).toMatchObject({
      name: 'ChartError',
      code: 'invalid',
      message: 'The period is not one of 1M, 3M, 6M, 1Y, All',
    });
  });
});
