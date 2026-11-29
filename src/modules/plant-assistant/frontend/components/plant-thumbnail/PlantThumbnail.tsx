import { Sprout } from 'lucide-react';

export type ThumbnailSize = 'small' | 'card' | 'large';

export interface PlantThumbnailProps {
  photoUrl: string | null;
  size: ThumbnailSize;
}

const PHOTO_CLASSES: Record<ThumbnailSize, string> = {
  small: 'size-12 rounded-xl',
  card: 'aspect-[4/3] w-full rounded-xl',
  large: 'aspect-[4/3] w-full rounded-2xl',
};

// A large placeholder stays a low banner, so the plant's details stay in view without a photo.
// A card's placeholder keeps the photo's shape, so the cards in a row line up.
const PLACEHOLDER_CLASSES: Record<ThumbnailSize, string> = {
  small: 'size-12 rounded-xl',
  card: 'aspect-[4/3] w-full rounded-xl',
  large: 'h-28 w-full rounded-2xl',
};

const ICON_SIZES: Record<ThumbnailSize, number> = {
  small: 24,
  card: 56,
  large: 56,
};

const LOADING: Record<ThumbnailSize, 'lazy' | 'eager'> = {
  small: 'lazy',
  card: 'lazy',
  large: 'eager',
};

// The plant's name always sits next to it, so the picture has no text of its own.
export const PlantThumbnail = ({ photoUrl, size }: PlantThumbnailProps) =>
  photoUrl === null ? (
    <span
      className={`bg-dex-surface text-dex-ink-muted flex shrink-0 items-center justify-center ${PLACEHOLDER_CLASSES[size]}`}
    >
      <Sprout size={ICON_SIZES[size]} aria-hidden />
    </span>
  ) : (
    <img
      src={photoUrl}
      alt=""
      loading={LOADING[size]}
      className={`shrink-0 object-cover ${PHOTO_CLASSES[size]}`}
    />
  );
