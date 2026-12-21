import { AssetImage } from '#platform/frontend';
import { seriesColour } from '../../../components/series/seriesColours.ts';

export interface PartnerMarkProps {
  username: string;
  colour: number;
  src: string | null;
}

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

const initialOf = (username: string): string => {
  const [first] = graphemes.segment(username);
  return first?.segment.toUpperCase() ?? '';
};

export const PartnerMark = ({ username, colour, src }: PartnerMarkProps) => (
  <span
    aria-hidden
    className="bg-dex-surface text-dex-ink relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-3 text-lg font-extrabold"
    style={{ borderColor: seriesColour(colour) }}
  >
    {initialOf(username)}
    {src !== null && (
      <AssetImage src={src} className="bg-dex-surface absolute inset-0 size-full object-contain" />
    )}
  </span>
);
