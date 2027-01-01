import type { RegisterModule } from '#platform/backend';
import { chartService } from './domain/chart/index.ts';
import { entriesImportService, entriesService } from './domain/entries/index.ts';
import { usersService } from './domain/users/index.ts';
import { chartRoutes } from './routes/chart.ts';
import { entriesRoutes } from './routes/entries.ts';
import { statusRoutes } from './routes/status.ts';
import { usersRoutes } from './routes/users.ts';

export const register: RegisterModule = ({
  router,
  storage,
  today,
  currentUser,
  accounts,
  setTileBadge,
}) => {
  const entries = entriesService(storage, { today });
  const entriesImport = entriesImportService(storage, { today });
  const users = usersService({ accounts, entries });
  const chart = chartService({ today, users, entries });
  setTileBadge((accountId) => entries.countOnBadge(accountId));
  router.use(statusRoutes({ entries, today, currentUser }));
  router.use(usersRoutes({ users, currentUser }));
  router.use(entriesRoutes({ entries, entriesImport, users, today, currentUser }));
  router.use(chartRoutes({ chart, currentUser }));
};
