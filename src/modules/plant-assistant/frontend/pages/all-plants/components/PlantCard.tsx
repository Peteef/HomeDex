import { PlantThumbnail } from '../../../components/plant-thumbnail/PlantThumbnail.tsx';
import { SelectableTagChip } from '../../../components/tag-chip/SelectableTagChip.tsx';
import { UrgencyLabel } from '../../../components/urgency-label/UrgencyLabel.tsx';
import { photoUrl } from '../../../features/plants/index.ts';
import type { PlantSummary } from '../../../features/plants/index.ts';

export interface PlantCardProps {
  plant: PlantSummary;
  onOpen: (plant: PlantSummary) => void;
  onSelectTag: (tag: string) => void;
}

const CARD_CLASSES =
  'hover:bg-dex-surface focus-visible:outline-dex-ink flex w-full flex-col items-start gap-2 rounded-2xl p-2 text-left transition-colors focus-visible:outline-3 focus-visible:outline-offset-2';

export const PlantCard = ({ plant, onOpen, onSelectTag }: PlantCardProps) => {
  const open = () => {
    onOpen(plant);
  };

  return (
    <li className="bg-dex-surface/80 flex flex-col rounded-2xl">
      <button type="button" onClick={open} className={CARD_CLASSES}>
        <PlantThumbnail photoUrl={photoUrl(plant)} size="card" />
        <span className="text-dex-ink max-w-full px-1 text-base font-bold break-words">
          {plant.name}
        </span>
        <span className="px-1">
          <UrgencyLabel urgency={plant.urgency} daysUntil={plant.daysUntil} />
        </span>
      </button>
      {plant.tags.length > 0 && (
        <ul className="-mt-1 flex flex-wrap gap-x-1 px-2 pb-1">
          {plant.tags.map((tag) => (
            <li key={tag} className="max-w-full">
              <SelectableTagChip tag={tag} onSelect={onSelectTag} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
};
