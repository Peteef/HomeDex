import type { PlantSummary } from '../../../features/plants/index.ts';
import { PlantCard } from './PlantCard.tsx';

export interface PlantGridProps {
  plants: PlantSummary[];
  onOpen: (plant: PlantSummary) => void;
  onSelectTag: (tag: string) => void;
}

export const PlantGrid = ({ plants, onOpen, onSelectTag }: PlantGridProps) => (
  <ul className="grid gap-2 lg:grid-cols-3 xl:grid-cols-4">
    {plants.map((plant) => (
      <PlantCard key={plant.id} plant={plant} onOpen={onOpen} onSelectTag={onSelectTag} />
    ))}
  </ul>
);
