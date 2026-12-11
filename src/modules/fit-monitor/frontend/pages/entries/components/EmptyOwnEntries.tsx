import { Button } from '#platform/frontend';
import { Plus } from 'lucide-react';
import { useText } from '../../../locales/index.ts';

export interface EmptyOwnEntriesProps {
  onAddWeight: () => void;
}

export const EmptyOwnEntries = ({ onAddWeight }: EmptyOwnEntriesProps) => {
  const text = useText('entries.emptyOwnEntries');
  const actions = useText('common.actions');

  return (
    <div className="flex flex-col items-center gap-3 py-4">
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
