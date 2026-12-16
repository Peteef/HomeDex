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
      choosePartner: 'Choose your partner',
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
      changePerMonth: 'Change per month',
      lowest: 'Lowest',
      highest: 'Highest',
    },
    emptyEntryCard: {
      message: 'No weights in this period',
    },
    lastWeighIn: {
      label: 'Last weigh-in',
    },
    partnerPicker: {
      label: 'Partners',
      noPartner: 'No partner',
      saveFailed: "Couldn't save your partner. Try again.",
    },
    partnerChoice: {
      label: 'Partner {{slot}}',
    },
    noPartnerArt: {
      message: 'No partner art yet.',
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
    importCsv: 'Import CSV',
    exportCsv: 'Export CSV',
    importDialog: {
      title: 'Import CSV',
    },
    importFileStep: {
      help: 'The file needs a date and a weight column, and may have a note column. Other columns are ignored. A row on a date you already have replaces that entry.',
      choose: 'Choose a CSV file',
      refusals: {
        tooLarge: 'The file is larger than 1 MB.',
        tooManyRows: 'The file has more than 5000 rows.',
        unreadable: "Couldn't read the file.",
      },
    },
    importPreview: {
      added_one: '{{count}} new',
      added_other: '{{count}} new',
      replaced_one: '{{count}} replaces an existing entry',
      replaced_other: '{{count}} replace existing entries',
      unchanged_one: '{{count}} unchanged',
      unchanged_other: '{{count}} unchanged',
      errors_one: '{{count}} row has an error',
      errors_other: '{{count}} rows have errors',
      noRows: 'The file has no rows.',
      errorRow: 'Row {{row}}: {{reason}}',
      reasons: {
        missingColumn: 'the file has no date or weight column',
        badRow: 'the row has extra cells or a broken quote',
        badDate: 'the date is not written as 2026-12-08',
        futureDate: 'the date is after today',
        badWeight: 'the weight is not a number such as 72.5',
        outOfRange: 'the weight is out of range (20 to 300 kg)',
        noteTooLong: 'the note is longer than 200 characters',
        repeatedDate: 'the date is already in an earlier row',
      },
      import: 'Import',
      importing: 'Importing…',
      nothingToImport: 'Nothing to import.',
      importFailed: "Couldn't import. Try again.",
    },
    importResult: {
      summary: 'Added {{added}}, replaced {{replaced}}.',
      close: 'Close',
    },
  },
} as const;
