import type { Entry } from '../../../../shared/api.ts';
import { readWeight } from '../../../features/entries/index.ts';
import { useFormat } from '../../../features/format/index.ts';
import { useText } from '../../../locales/index.ts';
import { EditableCell } from './EditableCell.tsx';

export interface EditableWeightCellProps {
  entry: Entry;
  blocked: boolean;
  onSave: (weightKg: number) => Promise<void>;
  onLostSaveFailure: () => void;
}

export const EditableWeightCell = ({
  entry,
  blocked,
  onSave,
  onLostSaveFailure,
}: EditableWeightCellProps) => {
  const text = useText('entries.editableWeightCell');
  const { formatDate, formatWeight, formatWeightForInput } = useFormat();

  return (
    <td className="p-1 whitespace-nowrap tabular-nums">
      <EditableCell
        label={text.label({ date: formatDate(entry.date) })}
        shown={formatWeight(entry.weightKg)}
        initialText={formatWeightForInput(entry.weightKg)}
        inputMode="decimal"
        read={readWeight}
        blocked={blocked}
        onSave={onSave}
        onLostSaveFailure={onLostSaveFailure}
      />
    </td>
  );
};
