import { Router } from 'express';
import { z } from 'zod';
import { AccountError } from '../domain/accounts/index.ts';
import type { AccountsService } from '../domain/accounts/index.ts';
import { currentUser } from '../infrastructure/http/auth/currentUser.ts';
import { domainErrorHandler } from '../infrastructure/http/domainErrorHandler.ts';
import { BAD_REQUEST, CONFLICT, FORBIDDEN, NO_CONTENT } from '../../shared/http/status.ts';

const INVALID_PARTNER_RESPONSE = { error: 'Invalid partner' };

const ACCOUNT_ERROR_STATUSES = { taken: CONFLICT, archived: FORBIDDEN };

const partnerBodySchema = z.object({ slot: z.number().int().positive().nullable() });

export interface PartnerRoutesOptions {
  accounts: AccountsService;
}

export const partnerRoutes = ({ accounts }: PartnerRoutesOptions): Router => {
  const router = Router();

  router.get('/', (req, res) => {
    res.json({ slot: accounts.partnerSlotOf(currentUser(req).id) });
  });

  router.put('/', (req, res) => {
    const body = partnerBodySchema.safeParse(req.body);

    if (!body.success) {
      res.status(BAD_REQUEST).json(INVALID_PARTNER_RESPONSE);
      return;
    }

    accounts.choosePartner(currentUser(req).id, body.data.slot);
    res.status(NO_CONTENT).end();
  });

  router.use(domainErrorHandler(AccountError, ACCOUNT_ERROR_STATUSES));
  return router;
};
