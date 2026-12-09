export default {
  manifest: {
    name: 'Fit Monitor',
    description: "Everyone's weight over time",
  },
  layout: {
    title: 'Fit Monitor',
    tabs: {
      label: 'Views',
      chart: 'Chart',
      entries: 'Entries',
    },
  },
  chart: {
    title: 'Chart',
  },
  entries: {
    title: 'Entries',
  },
} as const;
