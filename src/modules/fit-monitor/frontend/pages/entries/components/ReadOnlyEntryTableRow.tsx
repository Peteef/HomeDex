import type { Entry } from '../../../../shared/api.ts';
import { WeightChange } from '../../../components/weight-change/WeightChange.tsx';
import { useFormat } from '../../../features/format/index.ts';

export interface ReadOnlyEntryTableRowProps {
  entry: Entry;
}

const CELL_CLASSES = 'px-4 py-3';

export const ReadOnlyEntryTableRow = ({ entry }: ReadOnlyEntryTableRowProps) => {
  const { formatChange, formatDate, formatWeight } = useFormat();

  return (
    <tr className="border-dex-line border-t">
      <th scope="row" className={`${CELL_CLASSES} text-left font-bold whitespace-nowrap`}>
        {formatDate(entry.date)}
      </th>
      <td className={`${CELL_CLASSES} whitespace-nowrap tabular-nums`}>
        {formatWeight(entry.weightKg)}
      </td>
      <td className={`${CELL_CLASSES} font-bold whitespace-nowrap tabular-nums`}>
        <WeightChange changeKg={entry.changeKg} text={formatChange(entry.changeKg)} />
      </td>
      <td className={`${CELL_CLASSES} break-words`}>{entry.note}</td>
    </tr>
  );
};
