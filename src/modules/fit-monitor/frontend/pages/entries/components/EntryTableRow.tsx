import type { Entry } from '../../../../shared/api.ts';
import { WeightChange } from '../../../components/weight-change/WeightChange.tsx';
import type { EntryValues } from '../../../features/entries/index.ts';
import { useFormat } from '../../../features/format/index.ts';
import { DeleteEntryButton } from './DeleteEntryButton.tsx';
import { EditableNoteCell } from './EditableNoteCell.tsx';
import { EditableWeightCell } from './EditableWeightCell.tsx';

export interface EntryTableRowProps {
  entry: Entry;
  saving: boolean;
  onSave: (values: EntryValues) => Promise<void>;
  onDelete: (entry: Entry) => void;
  onLostSaveFailure: () => void;
}

export const EntryTableRow = ({
  entry,
  saving,
  onSave,
  onDelete,
  onLostSaveFailure,
}: EntryTableRowProps) => {
  const { formatChange, formatDate } = useFormat();
  const { date, weightKg, note } = entry;

  return (
    <tr className="border-dex-line border-t">
      <th scope="row" className="px-4 py-1 text-left font-bold whitespace-nowrap">
        {formatDate(date)}
      </th>
      <EditableWeightCell
        entry={entry}
        blocked={saving}
        onSave={(changed) => onSave({ date, weightKg: changed, note })}
        onLostSaveFailure={onLostSaveFailure}
      />
      <td className="px-4 py-1 font-bold whitespace-nowrap tabular-nums">
        <WeightChange changeKg={entry.changeKg} text={formatChange(entry.changeKg)} />
      </td>
      <EditableNoteCell
        entry={entry}
        blocked={saving}
        onSave={(changed) => onSave({ date, weightKg, note: changed })}
        onLostSaveFailure={onLostSaveFailure}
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
