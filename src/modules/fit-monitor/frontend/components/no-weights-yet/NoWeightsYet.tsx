import { AssetImage, Button } from '#platform/frontend';
import { Plus } from 'lucide-react';
import { useText } from '../../locales/index.ts';

export interface NoWeightsYetProps {
  artSrc: string;
  onAddWeight: () => void;
}

export const NoWeightsYet = ({ artSrc, onAddWeight }: NoWeightsYetProps) => {
  const text = useText('components.noWeightsYet');
  const actions = useText('common.actions');

  return (
    <div className="flex flex-col items-center gap-3 py-4">
      <AssetImage src={artSrc} className="size-24 object-contain" />
      <p role="status" className="text-dex-ink-muted text-center text-base font-bold">
        {text.message}
      </p>
      <Button onClick={onAddWeight}>
        <Plus size={18} aria-hidden />
        {actions.addWeight}
      </Button>
    </div>
  );
};
