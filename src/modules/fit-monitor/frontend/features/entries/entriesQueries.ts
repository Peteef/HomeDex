import { useMutation, useMutationState, useQueryClient } from '@tanstack/react-query';
import { useLiveQuery } from '#platform/frontend';
import { deleteEntry, fetchEntries, fetchUsers, saveEntry } from './internal/entriesApi.ts';
import type { EntriesOwner } from './owner.ts';
import type { EntryValues } from './types.ts';

export const MODULE_QUERY_KEY = ['fit-monitor'] as const;
const ENTRIES_QUERY_KEY = [...MODULE_QUERY_KEY, 'entries'] as const;
const USERS_QUERY_KEY = [...MODULE_QUERY_KEY, 'users'] as const;
const SAVE_MUTATION_KEY = [...MODULE_QUERY_KEY, 'save'] as const;

export const useEntries = (owner: EntriesOwner) =>
  useLiveQuery({
    queryKey: [...ENTRIES_QUERY_KEY, owner],
    queryFn: () => fetchEntries(owner),
  });

export const useUsers = () =>
  useLiveQuery({
    queryKey: USERS_QUERY_KEY,
    queryFn: fetchUsers,
  });

export const useRefreshModule = () => {
  const queryClient = useQueryClient();
  return (): Promise<void> => queryClient.invalidateQueries({ queryKey: MODULE_QUERY_KEY });
};

export const useSaveEntry = () => {
  const refreshModule = useRefreshModule();

  return useMutation({
    mutationKey: SAVE_MUTATION_KEY,
    mutationFn: saveEntry,
    onSuccess: refreshModule,
  });
};

export const useSavingDates = (): string[] =>
  useMutationState({
    filters: { mutationKey: SAVE_MUTATION_KEY, status: 'pending' },
    select: (mutation) => (mutation.state.variables as EntryValues).date,
  });

export const useDeleteEntry = () => {
  const refreshModule = useRefreshModule();

  return useMutation({
    mutationFn: deleteEntry,
    onSuccess: refreshModule,
  });
};
