import type { Entry } from '../../../../shared/api.ts';
import { MobileEntrySummary } from './MobileEntrySummary.tsx';

export interface MobileEntryRowProps {
  entry: Entry;
  onOpen: (entry: Entry) => void;
}

const ROW_CLASSES =
  'hover:bg-dex-surface focus-visible:outline-dex-ink flex min-h-11 w-full rounded-2xl px-4 py-3 text-left transition-colors focus-visible:outline-3 focus-visible:outline-offset-2';

export const MobileEntryRow = ({ entry, onOpen }: MobileEntryRowProps) => (
  <li className="bg-dex-surface/80 rounded-2xl">
    <button
      type="button"
      className={ROW_CLASSES}
      onClick={() => {
        onOpen(entry);
      }}
    >
      <MobileEntrySummary entry={entry} />
    </button>
  </li>
);
