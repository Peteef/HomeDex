import { Router } from 'express';
import type { AccountsService } from '../domain/accounts/index.ts';

export interface PartnersRoutesOptions {
  accounts: AccountsService;
}

export const partnersRoutes = ({ accounts }: PartnersRoutesOptions): Router => {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({ slots: accounts.availablePartnerSlots() });
  });

  return router;
};
