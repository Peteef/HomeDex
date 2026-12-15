import { Button } from '#platform/frontend';
import type { ImportAnswer } from '../../../../shared/api.ts';
import { useText } from '../../../locales/index.ts';

export interface ImportResultProps {
  answer: ImportAnswer;
  onClose: () => void;
}

export const ImportResult = ({ answer, onClose }: ImportResultProps) => {
  const text = useText('entries.importResult');

  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="text-base font-bold">
        {text.summary({ added: answer.added, replaced: answer.replaced })}
      </p>
      <Button variant="secondary" onClick={onClose}>
        {text.close}
      </Button>
    </div>
  );
};
