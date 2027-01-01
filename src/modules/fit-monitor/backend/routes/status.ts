import { Router } from 'express';
import type { Request } from 'express';
import type { CurrentUser } from '#platform/backend';
import type { StatusAnswer } from '../../shared/api.ts';
import type { EntriesService } from '../domain/entries/index.ts';

export interface StatusRoutesOptions {
  entries: EntriesService;
  today: () => string;
  currentUser: (req: Request) => CurrentUser;
}

export const statusRoutes = ({ entries, today, currentUser }: StatusRoutesOptions): Router => {
  const router = Router();

  router.get('/status', (req, res) => {
    const answer: StatusAnswer = { today: today(), ...entries.status(currentUser(req).id) };
    res.json(answer);
  });

  return router;
};
