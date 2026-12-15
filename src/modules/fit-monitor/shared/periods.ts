export const PERIODS = ['1M', '3M', '6M', '1Y', 'All'] as const;

export type Period = (typeof PERIODS)[number];

export const DEFAULT_PERIOD: Period = '3M';

export const isPeriod = (text: string): text is Period => PERIODS.some((period) => period === text);
