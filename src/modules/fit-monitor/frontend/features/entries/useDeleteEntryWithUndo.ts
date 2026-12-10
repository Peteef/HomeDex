import { useNotice } from '#platform/frontend';
import type { Entry } from '../../../shared/api.ts';
import { useDeleteEntry, useEntries, useSaveEntry } from './entriesQueries.ts';
import type { EntryValues } from './types.ts';

export type EntryNotice =
  | { kind: 'deleted'; entry: EntryValues }
  | { kind: 'deleteFailed' }
  | { kind: 'undoFailed' }
  | { kind: 'saveFailed' };

export const useDeleteEntryWithUndo = () => {
  const ownEntries = useEntries(null);
  const remove = useDeleteEntry();
  const restore = useSaveEntry();
  const notices = useNotice<EntryNotice>();

  // A new entry on the deleted date, from any form or device, closes the notice, so Undo cannot
  // overwrite it. The restore's own entry does not count: its success closes the notice anyway.
  const deletedDate = notices.notice?.kind === 'deleted' ? notices.notice.entry.date : null;

  const dateTakenAgain =
    deletedDate !== null &&
    !restore.isPending &&
    ownEntries.data?.entries.some(({ date }) => date === deletedDate) === true;

  const notice = dateTakenAgain ? null : notices.notice;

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

  const showSaveFailed = (): void => {
    notices.show({ kind: 'saveFailed' });
  };

  const undo = (): void => {
    if (notice?.kind !== 'deleted') {
      return;
    }

    restore.mutate(notice.entry, { onSuccess: notices.hide, onError: showUndoFailed });
  };

  return {
    delete: deleteEntry,
    showSaveFailed,
    notice,
    canUndo: notice?.kind === 'deleted',
    undoing: restore.isPending,
    undo,
    pause: notices.pause,
    resume: notices.resume,
  };
};
