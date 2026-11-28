import { Button } from '#platform/frontend';
import { useText } from '../../../locales/index.ts';

export interface DeleteConfirmationProps {
  deleting: boolean;
  failed: boolean;
  onDelete: () => void;
}

export const DeleteConfirmation = ({ deleting, failed, onDelete }: DeleteConfirmationProps) => {
  const text = useText('allPlants.deleteConfirmation');

  return (
    <div className="flex flex-col gap-4">
      <p className="text-base">{text.warning}</p>
      {failed && (
        <p role="alert" className="text-dex-red-text text-base font-bold">
          {text.failed}
        </p>
      )}
      <Button className="w-full" disabled={deleting} onClick={onDelete}>
        {deleting ? text.deleting : text.delete}
      </Button>
    </div>
  );
};
