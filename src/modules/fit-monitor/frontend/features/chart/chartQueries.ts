import { useLiveQuery } from '#platform/frontend';
import type { Period } from '../../../shared/periods.ts';
import { MODULE_QUERY_KEY } from '../entries/index.ts';
import { fetchChart } from './internal/chartApi.ts';

const CHART_QUERY_KEY = [...MODULE_QUERY_KEY, 'chart'] as const;

export const useChart = (period: Period) =>
  useLiveQuery({
    queryKey: [...CHART_QUERY_KEY, period],
    queryFn: () => fetchChart(period),
    keepPrevious: true,
  });
