import { Router } from 'express';
import type { Request } from 'express';
import { z } from 'zod';
import { domainErrorHandler } from '#platform/backend';
import type { CurrentUser } from '#platform/backend';
import { BAD_REQUEST, NO_CONTENT } from '#platform/shared';
import type { EntriesAnswer, ImportAnswer } from '../../shared/api.ts';
import { EntryError } from '../domain/entries/index.ts';
import type { EntriesImportService, EntriesService } from '../domain/entries/index.ts';
import { UserError } from '../domain/users/index.ts';
import type { UsersService } from '../domain/users/index.ts';
import { rejectInvalidDate } from './params.ts';

const INVALID_ACCOUNT_RESPONSE = { error: 'Invalid account' };
const INVALID_ENTRY_RESPONSE = { error: 'Invalid entry' };
const INVALID_IMPORT_RESPONSE = { error: 'Invalid import' };

const DIGITS = /^\d+$/;

const accountIdSchema = z
  .string()
  .regex(DIGITS)
  .transform(Number)
  .pipe(z.number().int().positive());

const entriesQuerySchema = z.object({ account: accountIdSchema.optional() });

const entryBodySchema = z.object({ weightKg: z.number(), note: z.string().nullable() });

const importBodySchema = z.object({
  rows: z.array(entryBodySchema.extend({ date: z.string() })),
});

export interface EntriesRoutesOptions {
  entries: EntriesService;
  entriesImport: EntriesImportService;
  users: UsersService;
  today: () => string;
  currentUser: (req: Request) => CurrentUser;
}

export const entriesRoutes = ({
  entries,
  entriesImport,
  users,
  today,
  currentUser,
}: EntriesRoutesOptions): Router => {
  const router = Router();
  router.param('date', rejectInvalidDate);

  router.get('/entries', (req, res) => {
    const query = entriesQuerySchema.safeParse(req.query);

    if (!query.success) {
      res.status(BAD_REQUEST).json(INVALID_ACCOUNT_RESPONSE);
      return;
    }

    const me = currentUser(req).id;
    const accountId = query.data.account ?? me;

    const answer: EntriesAnswer = {
      today: today(),
      user: users.requireShown(me, accountId),
      entries: entries.list(accountId),
    };

    res.json(answer);
  });

  router.put('/entries/:date', (req, res) => {
    const body = entryBodySchema.safeParse(req.body);

    if (!body.success) {
      res.status(BAD_REQUEST).json(INVALID_ENTRY_RESPONSE);
      return;
    }

    entries.save(currentUser(req).id, req.params.date, body.data);
    res.status(NO_CONTENT).end();
  });

  router.post('/entries/import', (req, res) => {
    const body = importBodySchema.safeParse(req.body);

    if (!body.success) {
      res.status(BAD_REQUEST).json(INVALID_IMPORT_RESPONSE);
      return;
    }

    const answer: ImportAnswer = entriesImport.importRows(currentUser(req).id, body.data.rows);
    res.json(answer);
  });

  router.delete('/entries/:date', (req, res) => {
    entries.remove(currentUser(req).id, req.params.date);
    res.status(NO_CONTENT).end();
  });

  router.use(domainErrorHandler(EntryError));
  router.use(domainErrorHandler(UserError));
  return router;
};
