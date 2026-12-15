import { seriesColour } from '../../../components/series/seriesColours.ts';

export interface PartnerMarkProps {
  username: string;
  colour: number;
}

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

const initialOf = (username: string): string => {
  const [first] = graphemes.segment(username);
  return first?.segment.toUpperCase() ?? '';
};

export const PartnerMark = ({ username, colour }: PartnerMarkProps) => (
  <span
    aria-hidden
    className="bg-dex-surface text-dex-ink flex size-11 shrink-0 items-center justify-center rounded-full border-3 text-lg font-extrabold"
    style={{ borderColor: seriesColour(colour) }}
  >
    {initialOf(username)}
  </span>
);
