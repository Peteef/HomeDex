import { Dialog } from '#platform/frontend';
import type { ImportAnswer } from '../../../../shared/api.ts';
import type { EntriesCsvReading } from '../../../features/csv/index.ts';
import { useText } from '../../../locales/index.ts';
import { ImportFileStep } from './ImportFileStep.tsx';
import type { FileRefusal } from './ImportFileStep.tsx';
import { ImportPreview } from './ImportPreview.tsx';
import { ImportResult } from './ImportResult.tsx';

export type ImportStep =
  | { name: 'choose'; refusal: FileRefusal | null }
  | { name: 'preview'; reading: EntriesCsvReading }
  | { name: 'done'; answer: ImportAnswer };

export interface ImportDialogProps {
  step: ImportStep;
  saving: boolean;
  saveFailed: boolean;
  onChoose: (file: File) => void;
  onImport: () => void;
  onClose: () => void;
}

export const ImportDialog = ({
  step,
  saving,
  saveFailed,
  onChoose,
  onImport,
  onClose,
}: ImportDialogProps) => {
  const text = useText('entries.importDialog');

  const renderStep = () => {
    switch (step.name) {
      case 'choose':
        return <ImportFileStep refusal={step.refusal} onChoose={onChoose} />;
      case 'preview':
        return (
          <ImportPreview
            reading={step.reading}
            saving={saving}
            saveFailed={saveFailed}
            onImport={onImport}
          />
        );
      case 'done':
        return <ImportResult answer={step.answer} onClose={onClose} />;
    }
  };

  return (
    <Dialog open title={text.title} onClose={onClose}>
      {renderStep()}
    </Dialog>
  );
};
