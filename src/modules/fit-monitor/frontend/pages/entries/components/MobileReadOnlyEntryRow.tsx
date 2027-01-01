import type { Entry } from '../../../../shared/api.ts';
import { MobileEntrySummary } from './MobileEntrySummary.tsx';

export interface MobileReadOnlyEntryRowProps {
  entry: Entry;
}

export const MobileReadOnlyEntryRow = ({ entry }: MobileReadOnlyEntryRowProps) => (
  <li className="bg-dex-surface/80 flex rounded-2xl px-4 py-3">
    <MobileEntrySummary entry={entry} />
  </li>
);
