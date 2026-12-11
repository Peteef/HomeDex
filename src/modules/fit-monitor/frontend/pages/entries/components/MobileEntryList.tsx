import type { Entry } from '../../../../shared/api.ts';
import { MobileEntryRow } from './MobileEntryRow.tsx';

export interface MobileEntryListProps {
  entries: Entry[];
  onOpen: (entry: Entry) => void;
}

export const MobileEntryList = ({ entries, onOpen }: MobileEntryListProps) => (
  <ul className="flex flex-col gap-2">
    {entries.map((entry) => (
      <MobileEntryRow key={entry.date} entry={entry} onOpen={onOpen} />
    ))}
  </ul>
);
