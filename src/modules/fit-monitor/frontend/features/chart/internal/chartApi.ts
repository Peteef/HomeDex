import { getJson } from '#platform/frontend';
import type { ChartAnswer } from '../../../../shared/api.ts';
import type { Period } from '../../../../shared/periods.ts';

const CHART_PATH = '/m/fit-monitor/chart';

export const fetchChart = (period: Period): Promise<ChartAnswer> =>
  getJson<ChartAnswer>(`${CHART_PATH}?period=${period}`);
