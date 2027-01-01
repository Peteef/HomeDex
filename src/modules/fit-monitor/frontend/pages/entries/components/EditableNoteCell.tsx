import type { Entry } from '../../../../shared/api.ts';
import { readNote } from '../../../features/entries/index.ts';
import { useFormat } from '../../../features/format/index.ts';
import { useText } from '../../../locales/index.ts';
import { EditableCell } from './EditableCell.tsx';

export interface EditableNoteCellProps {
  entry: Entry;
  blocked: boolean;
  onSave: (note: string | null) => Promise<void>;
  onLostSaveFailure: () => void;
}

export const EditableNoteCell = ({
  entry,
  blocked,
  onSave,
  onLostSaveFailure,
}: EditableNoteCellProps) => {
  const text = useText('entries.editableNoteCell');
  const { formatDate } = useFormat();
  const note = entry.note ?? '';

  return (
    <td className="p-1">
      <EditableCell
        label={text.label({ date: formatDate(entry.date) })}
        shown={note}
        initialText={note}
        inputMode="text"
        read={readNote}
        blocked={blocked}
        onSave={onSave}
        onLostSaveFailure={onLostSaveFailure}
      />
    </td>
  );
};
