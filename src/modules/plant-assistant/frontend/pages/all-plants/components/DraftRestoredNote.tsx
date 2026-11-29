import { Button } from '#platform/frontend';
import { useText } from '../../../locales/index.ts';

export interface DraftRestoredNoteProps {
  onStartOver: () => void;
}

export const DraftRestoredNote = ({ onStartOver }: DraftRestoredNoteProps) => {
  const text = useText('allPlants.plantForm.draft');

  return (
    <div className="bg-dex-amber-soft flex flex-wrap items-center gap-2 rounded-2xl py-2 pr-2 pl-5">
      <p className="text-dex-amber-text min-w-0 flex-1 text-base font-bold">{text.restored}</p>
      <Button variant="secondary" onClick={onStartOver}>
        {text.startOver}
      </Button>
    </div>
  );
};
