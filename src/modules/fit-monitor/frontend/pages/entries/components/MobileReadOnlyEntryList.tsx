import type { Entry } from '../../../../shared/api.ts';
import { MobileReadOnlyEntryRow } from './MobileReadOnlyEntryRow.tsx';

export interface MobileReadOnlyEntryListProps {
  entries: Entry[];
}

export const MobileReadOnlyEntryList = ({ entries }: MobileReadOnlyEntryListProps) => (
  <ul className="flex flex-col gap-2">
    {entries.map((entry) => (
      <MobileReadOnlyEntryRow key={entry.date} entry={entry} />
    ))}
  </ul>
);
