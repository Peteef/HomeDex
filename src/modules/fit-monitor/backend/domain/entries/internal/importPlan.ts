import type { ImportAnswer } from '../../../../shared/api.ts';
import type { NewEntry, StoredEntry } from './entryRepository.ts';

export interface ImportPlan {
  changes: NewEntry[];
  answer: ImportAnswer;
}

type ImportOutcome = keyof ImportAnswer;

interface ClassifiedEntry {
  entry: NewEntry;
  outcome: ImportOutcome;
}

const isSameEntry = (stored: StoredEntry, entry: NewEntry): boolean =>
  stored.weightTenths === entry.weightTenths && stored.note === entry.note;

const outcomeOf = (stored: StoredEntry | undefined, entry: NewEntry): ImportOutcome => {
  if (stored === undefined) {
    return 'added';
  }

  return isSameEntry(stored, entry) ? 'unchanged' : 'replaced';
};

const countOf = (classified: ClassifiedEntry[], outcome: ImportOutcome): number =>
  classified.filter((entry) => entry.outcome === outcome).length;

const isChange = ({ outcome }: ClassifiedEntry): boolean => outcome !== 'unchanged';

export const planImport = (stored: StoredEntry[], imported: NewEntry[]): ImportPlan => {
  const storedByDate = new Map(stored.map((entry) => [entry.entryOn, entry]));

  const classified = imported.map((entry) => ({
    entry,
    outcome: outcomeOf(storedByDate.get(entry.entryOn), entry),
  }));

  return {
    changes: classified.filter(isChange).map(({ entry }) => entry),
    answer: {
      added: countOf(classified, 'added'),
      replaced: countOf(classified, 'replaced'),
      unchanged: countOf(classified, 'unchanged'),
    },
  };
};
