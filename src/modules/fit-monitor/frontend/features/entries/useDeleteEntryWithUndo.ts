import { useNotice } from '#platform/frontend';
import { useEffect } from 'react';
import type { Entry } from '../../../shared/api.ts';
import { useDeleteEntry, useEntries, useSaveEntry } from './entriesQueries.ts';
import type { EntryValues } from './types.ts';

export type EntryNotice =
  | { kind: 'deleted'; entry: EntryValues; listedBefore: number }
  | { kind: 'deleteFailed' }
  | { kind: 'undoFailed' }
  | { kind: 'saveFailed' };

export const useDeleteEntryWithUndo = () => {
  const ownEntries = useEntries(null);
  const remove = useDeleteEntry();
  const restore = useSaveEntry();
  const notices = useNotice<EntryNotice>();

  const { hide } = notices;
  const deleted = notices.notice?.kind === 'deleted' ? notices.notice : null;

  // A new entry on the deleted date, from any form or device, closes the notice, so Undo cannot
  // overwrite it. Only a list fetched after the delete counts: when the refresh after the delete
  // fails, the old list still holds the date. The restore's own entry does not count either: its
  // success closes the notice anyway.
  const dateTakenAgain =
    deleted !== null &&
    !restore.isPending &&
    ownEntries.dataUpdatedAt > deleted.listedBefore &&
    ownEntries.data?.entries.some(({ date }) => date === deleted.entry.date) === true;

  useEffect(() => {
    if (dateTakenAgain) {
      hide();
    }
  }, [dateTakenAgain, hide]);

  const notice = dateTakenAgain ? null : notices.notice;

  const showDeleted = ({ date, weightKg, note }: Entry, listedBefore: number): void => {
    notices.show({ kind: 'deleted', entry: { date, weightKg, note }, listedBefore });
  };

  const showDeleteFailed = (): void => {
    notices.show({ kind: 'deleteFailed' });
  };

  // mutateAsync, because mutate's callbacks fire only for the latest of several deletes.
  const deleteEntry = (entry: Entry): Promise<void> => {
    const listedBefore = ownEntries.dataUpdatedAt;

    return remove.mutateAsync(entry.date).then(() => {
      showDeleted(entry, listedBefore);
    }, showDeleteFailed);
  };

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
