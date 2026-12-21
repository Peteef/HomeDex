import { AssetImage } from '../asset-image/AssetImage.tsx';
import { classNames } from '../classNames.ts';

export interface AvatarFaceProps {
  name: string;
  art: string | null;
  className: string;
}

// Full class names, so Tailwind finds them in the source.
const COLOURS = [
  'bg-avatar-red',
  'bg-avatar-blue',
  'bg-avatar-green',
  'bg-avatar-purple',
  'bg-avatar-orange',
  'bg-avatar-teal',
];

const FALLBACK_INITIAL = '?';

const colourOf = (name: string): string => {
  const codeSum = name
    .toLowerCase()
    .split('')
    .reduce((sum, unit) => sum + unit.charCodeAt(0), 0);

  return COLOURS[codeSum % COLOURS.length] ?? '';
};

const firstGrapheme = (text: string): string | undefined => {
  const [first] = new Intl.Segmenter().segment(text);
  return first?.segment;
};

const initialOf = (name: string): string =>
  (firstGrapheme(name.trim()) ?? FALLBACK_INITIAL).toLocaleUpperCase();

const PARTNER_CLASSES = 'bg-dex-surface text-dex-ink border-dex-line border';

export const AvatarFace = ({ name, art, className }: AvatarFaceProps) => (
  <span
    aria-hidden="true"
    className={classNames(
      'relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-extrabold',
      art === null ? `text-white ${colourOf(name)}` : PARTNER_CLASSES,
      className,
    )}
  >
    {initialOf(name)}
    {art !== null && (
      <AssetImage
        src={art}
        className="bg-dex-surface absolute inset-0 size-full object-contain p-0.5"
      />
    )}
  </span>
);
