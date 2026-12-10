import type { Entry } from '../../../../shared/api.ts';
import { EntryTableHead } from './EntryTableHead.tsx';
import { ReadOnlyEntryTableRow } from './ReadOnlyEntryTableRow.tsx';

export interface ReadOnlyEntryTableProps {
  entries: Entry[];
}

export const ReadOnlyEntryTable = ({ entries }: ReadOnlyEntryTableProps) => (
  <table className="text-dex-ink w-full table-fixed border-collapse text-base">
    <EntryTableHead />
    <tbody>
      {entries.map((entry) => (
        <ReadOnlyEntryTableRow key={entry.date} entry={entry} />
      ))}
    </tbody>
  </table>
);
