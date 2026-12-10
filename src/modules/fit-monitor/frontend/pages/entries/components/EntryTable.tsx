import type { Entry } from '../../../../shared/api.ts';
import type { EntryValues } from '../../../features/entries/index.ts';
import { useText } from '../../../locales/index.ts';
import { EntryTableHead } from './EntryTableHead.tsx';
import { EntryTableRow } from './EntryTableRow.tsx';

export interface EntryTableProps {
  entries: Entry[];
  onSave: (values: EntryValues) => Promise<void>;
  onDelete: (entry: Entry) => void;
}

export const EntryTable = ({ entries, onSave, onDelete }: EntryTableProps) => {
  const text = useText('entries.entryTable');

  return (
    <table className="text-dex-ink w-full table-fixed border-collapse text-base">
      <EntryTableHead>
        <th scope="col" className="w-14">
          <span className="sr-only">{text.delete}</span>
        </th>
      </EntryTableHead>
      <tbody>
        {entries.map((entry) => (
          <EntryTableRow key={entry.date} entry={entry} onSave={onSave} onDelete={onDelete} />
        ))}
      </tbody>
    </table>
  );
};
