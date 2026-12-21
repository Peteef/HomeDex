interface AvatarColour {
  fill: string;
  ring: string;
}

// Full class names, so Tailwind finds them in the source.
const COLOURS: readonly AvatarColour[] = [
  { fill: 'bg-avatar-red', ring: 'border-avatar-red' },
  { fill: 'bg-avatar-blue', ring: 'border-avatar-blue' },
  { fill: 'bg-avatar-green', ring: 'border-avatar-green' },
  { fill: 'bg-avatar-purple', ring: 'border-avatar-purple' },
  { fill: 'bg-avatar-orange', ring: 'border-avatar-orange' },
  { fill: 'bg-avatar-teal', ring: 'border-avatar-teal' },
];

const HASH_MULTIPLIER = 31;
const FALLBACK_INITIAL = '?';

export const avatarColourOf = (name: string): AvatarColour => {
  const lower = name.toLowerCase();
  let hash = 0;

  for (let index = 0; index < lower.length; index++) {
    hash = (hash * HASH_MULTIPLIER + lower.charCodeAt(index)) % COLOURS.length;
  }

  return COLOURS[hash] ?? { fill: '', ring: '' };
};

const firstGrapheme = (text: string): string | undefined => {
  const [first] = new Intl.Segmenter().segment(text);
  return first?.segment;
};

export const initialOf = (name: string): string =>
  (firstGrapheme(name.trim()) ?? FALLBACK_INITIAL).toLocaleUpperCase();
