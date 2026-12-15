import { valueIf } from '#platform/shared';
import { FileUp } from 'lucide-react';
import { useId } from 'react';
import type { ChangeEvent } from 'react';
import { useText } from '../../../locales/index.ts';

export type FileRefusal = 'tooLarge' | 'tooManyRows' | 'unreadable';

export interface ImportFileStepProps {
  refusal: FileRefusal | null;
  onChoose: (file: File) => void;
}

const CSV_TYPES = '.csv,text/csv';

const CHOOSE_CLASSES =
  'bg-dex-red hover:bg-dex-red-deep focus-within:outline-dex-ink inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-base font-bold text-white transition-colors focus-within:outline-3 focus-within:outline-offset-2';

export const ImportFileStep = ({ refusal, onChoose }: ImportFileStepProps) => {
  const text = useText('entries.importFileStep');
  const refusalId = useId();

  const choose = (event: ChangeEvent<HTMLInputElement>): void => {
    const [file] = event.target.files ?? [];
    event.target.value = '';

    if (file !== undefined) {
      onChoose(file);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-dex-ink-muted text-base">{text.help}</p>
      <label className={CHOOSE_CLASSES}>
        <FileUp size={18} aria-hidden />
        {text.choose}
        <input
          type="file"
          accept={CSV_TYPES}
          className="sr-only"
          aria-describedby={valueIf(refusal !== null, refusalId)}
          onChange={choose}
        />
      </label>
      {refusal !== null && (
        <p id={refusalId} role="alert" className="text-dex-red-text text-base font-bold">
          {text.refusals[refusal]}
        </p>
      )}
    </div>
  );
};
