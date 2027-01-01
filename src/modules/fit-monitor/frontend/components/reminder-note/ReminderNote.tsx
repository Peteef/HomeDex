import { AssetImage, Button } from '#platform/frontend';
import { CircleAlert } from 'lucide-react';
import { useText } from '../../locales/index.ts';

export interface ReminderNoteProps {
  daysSinceLastEntry: number;
  artSrc: string;
  onAddWeight: () => void;
}

export const ReminderNote = ({ daysSinceLastEntry, artSrc, onAddWeight }: ReminderNoteProps) => {
  const text = useText('components.reminderNote');
  const actions = useText('common.actions');

  return (
    <div className="bg-dex-amber-soft border-dex-amber-text text-dex-amber-text flex items-center gap-2 rounded-2xl border pr-2 pl-4">
      <AssetImage src={artSrc} className="hidden size-11 shrink-0 object-contain lg:block" />
      <CircleAlert size={18} aria-hidden className="shrink-0" />
      <p className="min-w-0 flex-1 py-2 text-sm font-bold text-balance">
        {text.message({ count: daysSinceLastEntry })}
      </p>
      <Button variant="quiet" className="min-w-11 px-2! whitespace-nowrap" onClick={onAddWeight}>
        {actions.addWeight}
      </Button>
    </div>
  );
};
