import { getJson } from '#platform/frontend';
import type { StatusAnswer } from '../../../../shared/api.ts';

const STATUS_PATH = '/m/fit-monitor/status';

export const fetchStatus = (): Promise<StatusAnswer> => getJson<StatusAnswer>(STATUS_PATH);
