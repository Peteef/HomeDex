const ROUND_STEPS_KG = [0.5, 1, 2, 5, 10, 20, 25, 50];
const LARGEST_STEP_KG = 100;
const MAX_TICKS = 6;
const MIN_RANGE_KG = 2;

const multiplesAround = (lowest: number, highest: number, step: number): number[] => {
  const first = Math.floor(lowest / step);
  const last = Math.ceil(highest / step);
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * step);
};

export const weightTicks = (weights: number[]): number[] => {
  const lowest = Math.min(...weights);
  const highest = Math.max(...weights);
  const padding = Math.max(0, MIN_RANGE_KG - (highest - lowest)) / 2;

  const ticksEvery = (step: number): number[] =>
    multiplesAround(lowest - padding, highest + padding, step);

  const step =
    ROUND_STEPS_KG.find((each) => ticksEvery(each).length <= MAX_TICKS) ?? LARGEST_STEP_KG;

  return ticksEvery(step);
};
