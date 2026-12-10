import manifest from '../manifest.ts';

export type View = 'chart' | 'entries';

export const VIEWS: View[] = ['chart', 'entries'];

export const VIEW_PATHS: Record<View, string> = {
  chart: manifest.route,
  entries: `${manifest.route}/entries`,
};
