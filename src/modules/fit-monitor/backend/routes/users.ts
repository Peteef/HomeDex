import { Router } from 'express';
import type { Request } from 'express';
import type { CurrentUser } from '#platform/backend';
import type { UsersService } from '../domain/users/index.ts';

export interface UsersRoutesOptions {
  users: UsersService;
  currentUser: (req: Request) => CurrentUser;
}

export const usersRoutes = ({ users, currentUser }: UsersRoutesOptions): Router => {
  const router = Router();

  router.get('/users', (req, res) => {
    res.json({ users: users.shown(currentUser(req).id) });
  });

  return router;
};
