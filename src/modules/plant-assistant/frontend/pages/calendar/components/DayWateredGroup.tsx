import { useId } from 'react';
import type { CalendarWatering } from '../../../features/calendar/index.ts';
import { useText } from '../../../locales/index.ts';
import { DayWateredRow } from './DayWateredRow.tsx';

export interface DayWateredGroupProps {
  watered: CalendarWatering[];
  onOpen: (plant: CalendarWatering) => void;
}

export const DayWateredGroup = ({ watered, onOpen }: DayWateredGroupProps) => {
  const text = useText('calendar.dayPlants');
  const headingId = useId();

  return (
    <div className="flex flex-col gap-2">
      <p id={headingId} className="text-dex-ink-muted text-sm font-bold">
        {text.watered}
      </p>
      <ul aria-labelledby={headingId} className="flex flex-col gap-2">
        {watered.map((plant) => (
          <DayWateredRow key={plant.id} plant={plant} onOpen={onOpen} />
        ))}
      </ul>
    </div>
  );
};
