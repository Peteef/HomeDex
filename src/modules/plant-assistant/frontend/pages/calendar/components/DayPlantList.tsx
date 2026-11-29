import type { CalendarDay, CalendarWatering } from '../../../features/calendar/index.ts';
import { useText } from '../../../locales/index.ts';
import { DayPlantRow } from './DayPlantRow.tsx';
import { DayWateredGroup } from './DayWateredGroup.tsx';

export interface DayPlantListProps {
  day: CalendarDay;
  onOpen: (plant: CalendarWatering) => void;
}

export const DayPlantList = ({ day, onOpen }: DayPlantListProps) => {
  const text = useText('calendar.dayPlants');
  const hasPlants = day.plants.length > 0;
  const hasWatered = day.watered.length > 0;

  if (!hasPlants && !hasWatered) {
    return <p className="text-dex-ink-muted py-2 text-base font-bold">{text.nothing}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {hasPlants && (
        <ul className="flex flex-col gap-2">
          {day.plants.map((plant) => (
            <DayPlantRow key={plant.id} plant={plant} onOpen={onOpen} />
          ))}
        </ul>
      )}
      {hasWatered && <DayWateredGroup watered={day.watered} onOpen={onOpen} />}
    </div>
  );
};
