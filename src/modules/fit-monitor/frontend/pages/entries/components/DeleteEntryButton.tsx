import { IconButton } from '#platform/frontend';
import { X } from 'lucide-react';
import { useFormat } from '../../../features/format/index.ts';
import { useText } from '../../../locales/index.ts';

export interface DeleteEntryButtonProps {
  date: string;
  onDelete: () => void;
}

export const DeleteEntryButton = ({ date, onDelete }: DeleteEntryButtonProps) => {
  const text = useText('entries.deleteEntryButton');
  const { formatDate } = useFormat();

  return (
    <IconButton
      icon={<X size={20} aria-hidden />}
      label={text.label({ date: formatDate(date) })}
      onClick={onDelete}
    />
  );
};
