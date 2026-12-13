export const firstTimeOfEachLabel = (
  times: number[],
  labelOf: (time: number) => string,
): number[] => {
  const earliestByLabel = new Map(times.toReversed().map((time) => [labelOf(time), time]));
  return [...earliestByLabel.values()].toSorted((first, second) => first - second);
};
