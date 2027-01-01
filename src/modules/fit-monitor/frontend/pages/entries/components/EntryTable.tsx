import type { Entry } from '../../../../shared/api.ts';
import type { EntryValues } from '../../../features/entries/index.ts';
import { useText } from '../../../locales/index.ts';
import { EntryTableHead } from './EntryTableHead.tsx';
import { EntryTableRow } from './EntryTableRow.tsx';

export interface EntryTableProps {
  entries: Entry[];
  savingDates: string[];
  onSave: (values: EntryValues) => Promise<void>;
  onDelete: (entry: Entry) => void;
  onLostSaveFailure: () => void;
}

export const EntryTable = ({
  entries,
  savingDates,
  onSave,
  onDelete,
  onLostSaveFailure,
}: EntryTableProps) => {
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
          <EntryTableRow
            key={entry.date}
            entry={entry}
            saving={savingDates.includes(entry.date)}
            onSave={onSave}
            onDelete={onDelete}
            onLostSaveFailure={onLostSaveFailure}
          />
        ))}
      </tbody>
    </table>
  );
};
