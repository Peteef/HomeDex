import type { Translation } from '#platform/frontend';
import type en from './en.ts';

export default {
  manifest: {
    name: 'Fit Monitor',
    description: 'Waga domowników w czasie',
  },
  layout: {
    title: 'Fit Monitor',
    tabs: {
      label: 'Widoki',
      chart: 'Wykres',
      entries: 'Wpisy',
    },
  },
  chart: {
    title: 'Wykres',
  },
  entries: {
    title: 'Wpisy',
  },
} as const satisfies Translation<typeof en>;
