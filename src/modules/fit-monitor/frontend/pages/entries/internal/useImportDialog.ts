import { useState } from 'react';
import type { EntriesAnswer } from '../../../../shared/api.ts';
import { IMPORT_MAX_BYTES } from '../../../../shared/limits.ts';
import { decodeCsv, readEntriesCsv, useImportEntries } from '../../../features/csv/index.ts';
import type { FileRefusal } from '../components/ImportFileStep.tsx';
import type { ImportStep } from '../components/ImportDialog.tsx';

const CHOOSE: ImportStep = { name: 'choose', refusal: null };

const refused = (refusal: FileRefusal): ImportStep => ({
  name: 'choose',
  refusal,
});

const readStep = async (file: File, { today, entries }: EntriesAnswer): Promise<ImportStep> => {
  if (file.size > IMPORT_MAX_BYTES) {
    return refused('tooLarge');
  }

  const reading = readEntriesCsv(decodeCsv(await file.arrayBuffer()), {
    today,
    ownEntries: entries,
  });

  if (!reading.ok) {
    return refused(reading.error);
  }

  return {
    name: 'preview',
    reading: reading.value,
  };
};

const stepAfterReading = async (file: File, own: EntriesAnswer): Promise<ImportStep> => {
  try {
    return await readStep(file, own);
  } catch {
    return refused('unreadable');
  }
};

const unlessClosed =
  (next: ImportStep) =>
  (current: ImportStep | null): ImportStep | null => {
    if (current === null) {
      return null;
    }

    return next;
  };

export const useImportDialog = () => {
  const importEntries = useImportEntries();
  const [step, setStep] = useState<ImportStep | null>(null);

  const open = (): void => {
    importEntries.reset();
    setStep(CHOOSE);
  };

  const close = (): void => {
    setStep(null);
  };

  const choose = async (file: File, own: EntriesAnswer): Promise<void> => {
    setStep(unlessClosed(await stepAfterReading(file, own)));
  };

  const save = (): void => {
    if (step?.name !== 'preview') {
      return;
    }

    importEntries.mutate(step.reading.rows, {
      onSuccess: (answer) => {
        setStep(unlessClosed({ name: 'done', answer }));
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
