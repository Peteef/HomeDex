export type PartnerErrorCode = 'invalid';

export class PartnerError extends Error {
  readonly code: PartnerErrorCode;

  constructor(code: PartnerErrorCode, message: string) {
    super(message);
    this.name = 'PartnerError';
    this.code = code;
  }
}

export const invalidPartner = (message: string): PartnerError =>
  new PartnerError('invalid', message);
