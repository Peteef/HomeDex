import type { ChartUser } from '../../../../shared/api.ts';

export const hasAnyEntry = ({ lastEntryOn }: ChartUser): boolean => lastEntryOn !== null;

export const hasEntriesInPeriod = ({ entries }: ChartUser): boolean => entries.length > 0;

export const hasLineInPeriod = ({ entries }: ChartUser): boolean => entries.length > 1;
