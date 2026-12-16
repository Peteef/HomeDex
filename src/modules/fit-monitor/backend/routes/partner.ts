import { Router } from 'express';
import type { Request } from 'express';
import { z } from 'zod';
import { domainErrorHandler } from '#platform/backend';
import type { CurrentUser } from '#platform/backend';
import { BAD_REQUEST, NO_CONTENT } from '#platform/shared';
import { PartnerError } from '../domain/partners/index.ts';
import type { PartnersService } from '../domain/partners/index.ts';

const INVALID_PARTNER_RESPONSE = { error: 'Invalid partner' };

const partnerBodySchema = z.object({ slot: z.number().nullable() });

export interface PartnerRoutesOptions {
  partners: PartnersService;
  currentUser: (req: Request) => CurrentUser;
}

export const partnerRoutes = ({ partners, currentUser }: PartnerRoutesOptions): Router => {
  const router = Router();

  router.put('/partner', (req, res) => {
    const body = partnerBodySchema.safeParse(req.body);

    if (!body.success) {
      res.status(BAD_REQUEST).json(INVALID_PARTNER_RESPONSE);
      return;
    }

    partners.choose(currentUser(req).id, body.data.slot);
    res.status(NO_CONTENT).end();
  });

  router.use(domainErrorHandler(PartnerError));
  return router;
};
