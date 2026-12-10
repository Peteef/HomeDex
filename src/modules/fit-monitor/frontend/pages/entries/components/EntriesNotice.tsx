import { UndoNotice } from '#platform/frontend';
import type { EntryNotice } from '../../../features/entries/index.ts';
import { useFormat } from '../../../features/format/index.ts';
import { useText } from '../../../locales/index.ts';

export interface EntriesNoticeProps {
  notice: EntryNotice | null;
  canUndo: boolean;
  undoing: boolean;
  onUndo: () => void;
  onPause: () => void;
  onResume: () => void;
}

export const EntriesNotice = ({ notice, ...actions }: EntriesNoticeProps) => {
  const text = useText('entries.entriesNotice');
  const errorTexts = useText('common.errors');
  const { formatDate } = useFormat();

  const messageOf = (shown: EntryNotice | null): string | null => {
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
      case 'saveFailed':
        return errorTexts.saveFailed;
    }
  };

  return <UndoNotice message={messageOf(notice)} {...actions} />;
};
