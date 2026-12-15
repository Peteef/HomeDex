const FULL_COLOUR_FROM_KG = 1;
const FULL_STRENGTH = 1;
const PERCENT = 100;

const NEUTRAL_COLOUR = 'var(--color-dex-ink-muted)';
const LOSS_COLOUR = 'var(--color-dex-green-text)';
const GAIN_COLOUR = 'var(--color-dex-red-text)';

export const changeStrength = (changeKg: number | null): number =>
  Math.min(Math.abs(changeKg ?? 0) / FULL_COLOUR_FROM_KG, FULL_STRENGTH);

const directionColour = (changeKg: number): string => (changeKg < 0 ? LOSS_COLOUR : GAIN_COLOUR);

export const changeColour = (changeKg: number | null): string => {
  if (changeKg === null || changeKg === 0) {
    return NEUTRAL_COLOUR;
  }

  const percent = String(Math.round(changeStrength(changeKg) * PERCENT));
  return `color-mix(in oklab, ${directionColour(changeKg)} ${percent}%, ${NEUTRAL_COLOUR})`;
};
