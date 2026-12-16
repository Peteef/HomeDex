import { describe, expect, it } from 'vitest';
import { invalidPartner, PartnerError } from '../errors.ts';

describe('partner errors', () => {
  it('should build an invalid partner error with its message', () => {
    // When
    const error = invalidPartner('The slot is not from 1 to 12');

    // Then
    expect(error).toBeInstanceOf(PartnerError);

    expect(error).toMatchObject({
      name: 'PartnerError',
      code: 'invalid',
      message: 'The slot is not from 1 to 12',
    });
  });
});
