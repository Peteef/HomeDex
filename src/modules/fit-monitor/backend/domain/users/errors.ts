export type UserErrorCode = 'not_found';

export class UserError extends Error {
  readonly code: UserErrorCode;

  constructor(code: UserErrorCode, message: string) {
    super(message);
    this.name = 'UserError';
    this.code = code;
  }
}

export const userNotShown = (accountId: number): UserError =>
  new UserError('not_found', `No shown user with id ${String(accountId)}`);
