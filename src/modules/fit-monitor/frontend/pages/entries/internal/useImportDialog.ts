import { useState } from 'react';
import type { EntriesAnswer } from '../../../../shared/api.ts';
import { IMPORT_MAX_BYTES, IMPORT_MAX_ROWS } from '../../../../shared/limits.ts';
import { readEntriesCsv, useImportEntries } from '../../../features/csv/index.ts';
import type { EntriesCsvReading } from '../../../features/csv/index.ts';
import type { FileRefusal } from '../components/ImportFileStep.tsx';
import type { ImportStep } from '../components/ImportDialog.tsx';

const CHOOSE: ImportStep = { name: 'choose', refusal: null };

const refused = (refusal: FileRefusal): ImportStep => ({
  name: 'choose',
  refusal,
});

const dataRowCount = ({ counts, errors }: EntriesCsvReading): number =>
  counts.added + counts.replaced + counts.unchanged + errors.length;

const readText = async (file: File): Promise<string | null> => {
  try {
    return await file.text();
  } catch {
    return null;
  }
};

export const useImportDialog = (own: EntriesAnswer | undefined) => {
  const importEntries = useImportEntries();
  const [step, setStep] = useState<ImportStep | null>(null);

  const open = (): void => {
    importEntries.reset();
    setStep(CHOOSE);
  };

  const close = (): void => {
    setStep(null);
  };

  const stepAfterReading = async (file: File, { today, entries }: EntriesAnswer) => {
    if (file.size > IMPORT_MAX_BYTES) {
      return refused('tooLarge');
    }

    const text = await readText(file);

    if (text === null) {
      return refused('unreadable');
    }

    const reading = readEntriesCsv(text, { today, ownEntries: entries });

    if (dataRowCount(reading) > IMPORT_MAX_ROWS) {
      return refused('tooManyRows');
    }

    return { name: 'preview', reading } as const;
  };

  const choose = async (file: File): Promise<void> => {
    if (own === undefined) {
      return;
    }

    setStep(await stepAfterReading(file, own));
  };

  const save = (): void => {
    if (step?.name !== 'preview') {
      return;
    }

    importEntries.mutate(step.reading.rows, {
      onSuccess: (answer) => {
        setStep({ name: 'done', answer });
      },
    });
  };

  return {
    step,
    saving: importEntries.isPending,
    saveFailed: importEntries.isError,
    open,
    close,
    choose,
    save,
  };
};
