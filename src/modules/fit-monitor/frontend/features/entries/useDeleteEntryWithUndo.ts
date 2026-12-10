import { useNotice } from '#platform/frontend';
import type { Entry } from '../../../shared/api.ts';
import { useDeleteEntry, useSaveEntry } from './entriesQueries.ts';
import type { EntryValues } from './types.ts';

export type DeleteNotice =
  { kind: 'deleted'; entry: EntryValues } | { kind: 'deleteFailed' } | { kind: 'undoFailed' };

export const useDeleteEntryWithUndo = () => {
  const remove = useDeleteEntry();
  const restore = useSaveEntry();
  const notices = useNotice<DeleteNotice>();
  const { notice } = notices;

  const showDeleted = ({ date, weightKg, note }: Entry): void => {
    notices.show({ kind: 'deleted', entry: { date, weightKg, note } });
  };

  const showDeleteFailed = (): void => {
    notices.show({ kind: 'deleteFailed' });
  };

  // mutateAsync, because mutate's callbacks fire only for the latest of several deletes.
  const deleteEntry = (entry: Entry): Promise<void> =>
    remove.mutateAsync(entry.date).then(() => {
      showDeleted(entry);
    }, showDeleteFailed);

  const showUndoFailed = (): void => {
    notices.show({ kind: 'undoFailed' });
  };

  const undo = (): void => {
    if (notice?.kind !== 'deleted') {
      return;
    }

    restore.mutate(notice.entry, { onSuccess: notices.hide, onError: showUndoFailed });
  };

  return {
    delete: deleteEntry,
    notice,
    canUndo: notice?.kind === 'deleted',
    undoing: restore.isPending,
    undo,
    pause: notices.pause,
    resume: notices.resume,
  };
};
