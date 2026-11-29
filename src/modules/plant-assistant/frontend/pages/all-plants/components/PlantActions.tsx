import { Button } from '#platform/frontend';
import { Droplets, Pencil, Trash2 } from 'lucide-react';
import { useText } from '../../../locales/index.ts';

export interface PlantActionsProps {
  name: string;
  onWater: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export const PlantActions = ({ name, onWater, onEdit, onDelete }: PlantActionsProps) => {
  const text = useText('allPlants.plantActions');
  const actions = useText('common.actions');

  return (
    <div className="flex flex-col gap-2">
      <Button className="w-full" aria-label={actions.wateredLabel({ name })} onClick={onWater}>
        <Droplets size={18} aria-hidden />
        {actions.watered}
      </Button>
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onEdit}>
          <Pencil size={18} aria-hidden />
          {text.edit}
        </Button>
        <Button variant="secondary" className="flex-1" onClick={onDelete}>
          <Trash2 size={18} aria-hidden />
          {text.delete}
        </Button>
      </div>
    </div>
  );
};
