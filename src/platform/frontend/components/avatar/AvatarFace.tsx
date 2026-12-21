import { AssetImage } from '../asset-image/AssetImage.tsx';
import { classNames } from '../classNames.ts';
import { avatarColourOf, initialOf } from './avatarColours.ts';

export interface AvatarFaceProps {
  name: string;
  art: string | null;
  className: string;
}

interface PartnerFaceProps {
  name: string;
  art: string;
  className: string;
}

const PartnerFace = ({ name, art, className }: PartnerFaceProps) => (
  <span
    aria-hidden="true"
    className={classNames(
      'bg-dex-surface text-dex-ink relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border-3 font-extrabold',
      avatarColourOf(name).ring,
      className,
    )}
  >
    {initialOf(name)}
    <AssetImage
      src={art}
      className="bg-dex-surface absolute inset-0 size-full object-contain p-0.5"
    />
  </span>
);

export const AvatarFace = ({ name, art, className }: AvatarFaceProps) => {
  if (art !== null) {
    return <PartnerFace name={name} art={art} className={className} />;
  }

  return (
    <span
      aria-hidden="true"
      className={classNames(
        'flex shrink-0 items-center justify-center rounded-full font-extrabold text-white',
        avatarColourOf(name).fill,
        className,
      )}
    >
      {initialOf(name)}
    </span>
  );
};
