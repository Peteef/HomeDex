export type EntryErrorCode = 'invalid';

export class EntryError extends Error {
  readonly code: EntryErrorCode;

  constructor(code: EntryErrorCode, message: string) {
    super(message);
    this.name = 'EntryError';
    this.code = code;
  }
}

export const invalidEntry = (message: string): EntryError => new EntryError('invalid', message);
