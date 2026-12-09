import type { RegisterModule } from '#platform/backend';
import { entriesService } from './domain/entries/index.ts';
import { usersService } from './domain/users/index.ts';
import { entriesRoutes } from './routes/entries.ts';
import { statusRoutes } from './routes/status.ts';
import { usersRoutes } from './routes/users.ts';

export const register: RegisterModule = ({ router, storage, today, currentUser, accounts }) => {
  const entries = entriesService(storage, { today });
  const users = usersService({ accounts, entries });
  router.use(statusRoutes({ entries, today, currentUser }));
  router.use(usersRoutes({ users, currentUser }));
  router.use(entriesRoutes({ entries, users, today, currentUser }));
};
