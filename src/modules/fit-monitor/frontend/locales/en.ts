export default {
  manifest: {
    name: 'Fit Monitor',
    description: "Everyone's weight over time",
  },
  common: {
    actions: {
      addWeight: 'Add weight',
      save: 'Save',
      saving: 'Saving…',
    },
    errors: {
      weightInvalid: 'Enter a weight such as 72.5.',
      weightOutOfRange: 'Enter a weight from 20 to 300 kg.',
      noteTooLong: 'Use at most 200 characters.',
      saveFailed: "Couldn't save the entry. Try again.",
    },
  },
  components: {
    addWeightDialog: {
      title: 'Add weight',
      date: 'Date',
      replaces: 'You already have {{weight}} on this date. Saving replaces it.',
      checkFailed: "Couldn't check this date.",
      errors: {
        dateInvalid: 'Choose a date.',
        dateInFuture: "The date can't be after today.",
      },
    },
    entryFields: {
      weight: 'Weight',
      kg: 'kg',
      note: 'Note (optional)',
    },
    noWeightsYet: {
      message: 'No weights yet. Add your first one.',
    },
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
    loadFailed: "Couldn't load the chart.",
    periodButtons: {
      label: 'Period',
      periods: {
        '1M': '1M',
        '3M': '3M',
        '6M': '6M',
        '1Y': '1Y',
        All: 'All',
      },
    },
    trendSwitch: {
      label: 'Trend',
    },
    weightChart: {
      summary: 'Weights of {{names}}, {{dates}}. The Entries tab lists every value.',
    },
    chartLegend: {
      label: 'Legend',
    },
    emptyPeriod: {
      message: 'No weights in this period.',
    },
    entryCards: {
      label: 'Statistics',
    },
    entryCardHeader: {
      dexNumber: 'No. {{number}}',
      you: 'You',
    },
    entryCard: {
      changeIn: {
        '1M': 'in 1M',
        '3M': 'in 3M',
        '6M': 'in 6M',
        '1Y': 'in 1Y',
        All: 'in total',
      },
      averagePerMonth: 'Average per month',
      lowest: 'Lowest',
      highest: 'Highest',
    },
    emptyEntryCard: {
      message: 'No weights in this period',
    },
    noWeightsYetEntryCard: {
      message: 'No weights yet',
    },
    lastWeighIn: {
      label: 'Last weigh-in',
    },
  },
  entries: {
    title: 'Entries',
    loadFailed: "Couldn't load the entries.",
    usersLoadFailed: "Couldn't load who else has entries.",
    userPicker: {
      label: 'Whose entries',
      you: '{{username}} (you)',
    },
    emptyEntries: {
      message: 'No entries',
    },
    entryTableHead: {
      date: 'Date',
      weight: 'Weight',
      change: 'Change',
      note: 'Note',
    },
    entryTable: {
      delete: 'Delete',
    },
    editableWeightCell: {
      label: 'Weight on {{date}}',
    },
    editableNoteCell: {
      label: 'Note on {{date}}',
    },
    deleteEntryButton: {
      label: 'Delete the entry of {{date}}',
    },
    mobileEditEntrySheet: {
      title: 'Edit entry',
      delete: 'Delete',
    },
    entriesNotice: {
      deleted: 'Entry of {{date}} deleted.',
      deleteFailed: "Couldn't delete the entry. Try again.",
      undoFailed: "Couldn't restore the entry.",
    },
  },
} as const;
