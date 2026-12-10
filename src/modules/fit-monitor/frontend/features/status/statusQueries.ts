import { useLiveQuery } from '#platform/frontend';
import { MODULE_QUERY_KEY } from '../entries/index.ts';
import { fetchStatus } from './internal/statusApi.ts';

const STATUS_QUERY_KEY = [...MODULE_QUERY_KEY, 'status'] as const;

export const useStatus = () =>
  useLiveQuery({
    queryKey: STATUS_QUERY_KEY,
    queryFn: fetchStatus,
  });
