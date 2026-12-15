import { describe, expect, it } from 'vitest';
import { UserError, userNotShown } from '../errors.ts';

describe('user errors', () => {
  it('should build a not found error naming the account', () => {
    // When
    const error = userNotShown(42);

    // Then
    expect(error).toBeInstanceOf(UserError);

    expect(error).toMatchObject({
      name: 'UserError',
      code: 'not_found',
      message: 'No shown user with id 42',
    });
  });
});
