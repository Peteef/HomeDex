import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLiveQuery } from '#platform/frontend';
import { deleteEntry, fetchEntries, fetchUsers, saveEntry } from './internal/entriesApi.ts';

export const MODULE_QUERY_KEY = ['fit-monitor'] as const;
const ENTRIES_QUERY_KEY = [...MODULE_QUERY_KEY, 'entries'] as const;
const USERS_QUERY_KEY = [...MODULE_QUERY_KEY, 'users'] as const;

// null is the signed-in user.
export const useEntries = (accountId: number | null) =>
  useLiveQuery({
    queryKey: [...ENTRIES_QUERY_KEY, accountId],
    queryFn: () => fetchEntries(accountId),
  });

export const useUsers = () =>
  useLiveQuery({
    queryKey: USERS_QUERY_KEY,
    queryFn: fetchUsers,
  });

const useRefreshModule = () => {
  const queryClient = useQueryClient();
  return (): Promise<void> => queryClient.invalidateQueries({ queryKey: MODULE_QUERY_KEY });
};

export const useSaveEntry = () => {
  const refreshModule = useRefreshModule();

  return useMutation({
    mutationFn: saveEntry,
    onSuccess: refreshModule,
  });
};

export const useDeleteEntry = () => {
  const refreshModule = useRefreshModule();

  return useMutation({
    mutationFn: deleteEntry,
    onSuccess: refreshModule,
  });
};
