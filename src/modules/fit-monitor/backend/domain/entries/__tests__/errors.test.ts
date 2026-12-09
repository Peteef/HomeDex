import { describe, expect, it } from 'vitest';
import { EntryError, invalidEntry } from '../errors.ts';

describe('entry errors', () => {
  it('should build an invalid entry error with its message', () => {
    // When
    const error = invalidEntry('The date is after today');

    // Then
    expect(error).toBeInstanceOf(EntryError);

    expect(error).toMatchObject({
      name: 'EntryError',
      code: 'invalid',
      message: 'The date is after today',
    });
  });
});
