import { seriesColour } from '../../../components/series/seriesColours.ts';

export interface SeriesMarkProps {
  colour: number;
}

export const SeriesMark = ({ colour }: SeriesMarkProps) => (
  <span
    aria-hidden
    className="h-1 w-4 shrink-0 rounded-full"
    style={{ backgroundColor: seriesColour(colour) }}
  />
);
