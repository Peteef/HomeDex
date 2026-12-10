import { UndoNotice } from '#platform/frontend';
import type { DeleteNotice } from '../../../features/entries/index.ts';
import { useFormat } from '../../../features/format/index.ts';
import { useText } from '../../../locales/index.ts';

export interface DeleteEntryNoticeProps {
  notice: DeleteNotice | null;
  canUndo: boolean;
  undoing: boolean;
  onUndo: () => void;
  onPause: () => void;
  onResume: () => void;
}

export const DeleteEntryNotice = ({ notice, ...actions }: DeleteEntryNoticeProps) => {
  const text = useText('entries.deleteEntryNotice');
  const { formatDate } = useFormat();

  const messageOf = (shown: DeleteNotice | null): string | null => {
    if (shown === null) {
      return null;
    }

    switch (shown.kind) {
      case 'deleted':
        return text.deleted({ date: formatDate(shown.entry.date) });
      case 'deleteFailed':
        return text.deleteFailed;
      case 'undoFailed':
        return text.undoFailed;
    }
  };

  return <UndoNotice message={messageOf(notice)} {...actions} />;
};
