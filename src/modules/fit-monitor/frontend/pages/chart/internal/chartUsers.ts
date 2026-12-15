import type { ChartUser } from '../../../../shared/api.ts';

export type WeighedInUser = ChartUser & { daysSinceLastEntry: number };

export const hasAnyEntry = (user: ChartUser): user is WeighedInUser =>
  user.daysSinceLastEntry !== null;

export const hasEntriesInPeriod = ({ entries }: ChartUser): boolean => entries.length > 0;

export const hasLineInPeriod = ({ entries }: ChartUser): boolean => entries.length > 1;
