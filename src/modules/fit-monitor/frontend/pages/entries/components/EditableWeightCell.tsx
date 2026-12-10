import type { Entry } from '../../../../shared/api.ts';
import { readWeight } from '../../../features/entries/index.ts';
import { useFormat } from '../../../features/format/index.ts';
import { useText } from '../../../locales/index.ts';
import { EditableCell } from './EditableCell.tsx';

export interface EditableWeightCellProps {
  entry: Entry;
  onSave: (weightKg: number) => Promise<void>;
}

export const EditableWeightCell = ({ entry, onSave }: EditableWeightCellProps) => {
  const text = useText('entries.editableWeightCell');
  const { formatDate, formatWeight, formatWeightNumber } = useFormat();

  return (
    <td className="p-1 whitespace-nowrap tabular-nums">
      <EditableCell
        label={text.label({ date: formatDate(entry.date) })}
        shown={formatWeight(entry.weightKg)}
        initialText={formatWeightNumber(entry.weightKg)}
        inputMode="decimal"
        read={readWeight}
        onSave={onSave}
      />
    </td>
  );
};
