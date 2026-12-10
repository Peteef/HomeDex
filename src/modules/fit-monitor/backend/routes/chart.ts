import { Router } from 'express';
import type { Request } from 'express';
import { z } from 'zod';
import { domainErrorHandler } from '#platform/backend';
import type { CurrentUser } from '#platform/backend';
import { BAD_REQUEST } from '#platform/shared';
import { DEFAULT_PERIOD } from '../../shared/periods.ts';
import { ChartError } from '../domain/chart/index.ts';
import type { ChartService } from '../domain/chart/index.ts';

const INVALID_PERIOD_RESPONSE = { error: 'Invalid period' };

const chartQuerySchema = z.object({ period: z.string().optional() }).strict();

export interface ChartRoutesOptions {
  chart: ChartService;
  currentUser: (req: Request) => CurrentUser;
}

export const chartRoutes = ({ chart, currentUser }: ChartRoutesOptions): Router => {
  const router = Router();

  router.get('/chart', (req, res) => {
    const query = chartQuerySchema.safeParse(req.query);

    if (!query.success) {
      res.status(BAD_REQUEST).json(INVALID_PERIOD_RESPONSE);
      return;
    }

    res.json(chart.chart(currentUser(req).id, query.data.period ?? DEFAULT_PERIOD));
  });

  router.use(domainErrorHandler(ChartError));
  return router;
};
