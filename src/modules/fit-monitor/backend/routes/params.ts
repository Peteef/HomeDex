import type { RequestParamHandler } from 'express';
import { BAD_REQUEST } from '#platform/shared';
import { isEntryDate } from '../../shared/entryInput.ts';

const INVALID_DATE_RESPONSE = { error: 'Invalid date' };

export const rejectInvalidDate: RequestParamHandler = (_req, res, next, date: string) => {
  if (!isEntryDate(date)) {
    res.status(BAD_REQUEST).json(INVALID_DATE_RESPONSE);
    return;
  }

  next();
};
