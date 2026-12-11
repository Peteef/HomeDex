import { useNotice } from '#platform/frontend';
import { useEffect } from 'react';
import type { Entry } from '../../../shared/api.ts';
import { useDeleteEntry, useEntries, useSaveEntry } from './entriesQueries.ts';
import { YOU } from './owner.ts';
import type { EntryValues } from './types.ts';

export type EntryNotice =
  | { kind: 'deleted'; entry: EntryValues; listedBefore: number }
  | { kind: 'deleteFailed' }
  | { kind: 'undoFailed' }
  | { kind: 'saveFailed' };

export const useDeleteEntryWithUndo = () => {
  const ownEntries = useEntries(YOU);
  const remove = useDeleteEntry();
  const restore = useSaveEntry();
  const notices = useNotice<EntryNotice>();

  const { hide } = notices;
  const deleted = notices.notice?.kind === 'deleted' ? notices.notice : null;

  const listFetchedAfterDelete =
    deleted !== null && ownEntries.dataUpdatedAt > deleted.listedBefore;

  const listHasDeletedDate =
    ownEntries.data?.entries.some(({ date }) => date === deleted?.entry.date) === true;

  const dateTakenAgain = listFetchedAfterDelete && listHasDeletedDate && !restore.isPending;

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
