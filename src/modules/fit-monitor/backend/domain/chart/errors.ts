export type ChartErrorCode = 'invalid';

export class ChartError extends Error {
  readonly code: ChartErrorCode;

  constructor(code: ChartErrorCode, message: string) {
    super(message);
    this.name = 'ChartError';
    this.code = code;
  }
}

export const invalidChart = (message: string): ChartError => new ChartError('invalid', message);
