import type { Entry } from '../../../../shared/api.ts';
import type { EntryValues } from '../../../features/entries/index.ts';
import { useFormat } from '../../../features/format/index.ts';
import { DeleteEntryButton } from './DeleteEntryButton.tsx';
import { EditableNoteCell } from './EditableNoteCell.tsx';
import { EditableWeightCell } from './EditableWeightCell.tsx';

export interface EntryTableRowProps {
  entry: Entry;
  onSave: (values: EntryValues) => Promise<void>;
  onDelete: (entry: Entry) => void;
}

export const EntryTableRow = ({ entry, onSave, onDelete }: EntryTableRowProps) => {
  const { formatChange, formatDate } = useFormat();
  const { date, weightKg, note } = entry;

  return (
    <tr className="border-dex-line border-t">
      <th scope="row" className="px-4 py-1 text-left font-bold whitespace-nowrap">
        {formatDate(date)}
      </th>
      <EditableWeightCell
        entry={entry}
        onSave={(changed) => onSave({ date, weightKg: changed, note })}
      />
      <td className="text-dex-ink-muted px-4 py-1 font-bold whitespace-nowrap tabular-nums">
        {formatChange(entry.changeKg)}
      </td>
      <EditableNoteCell
        entry={entry}
        onSave={(changed) => onSave({ date, weightKg, note: changed })}
      />
      <td className="w-14 p-1">
        <DeleteEntryButton
          date={date}
          onDelete={() => {
            onDelete(entry);
          }}
        />
      </td>
    </tr>
  );
};
