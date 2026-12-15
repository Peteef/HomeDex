import type { Translation } from '#platform/frontend';
import type en from './en.ts';

export default {
  manifest: {
    name: 'Fit Monitor',
    description: 'Waga domowników w czasie',
  },
  common: {
    actions: {
      addWeight: 'Dodaj wagę',
      save: 'Zapisz',
      saving: 'Zapisywanie…',
    },
    errors: {
      weightInvalid: 'Wpisz wagę, na przykład 72,5.',
      weightOutOfRange: 'Wpisz wagę od 20 do 300 kg.',
      noteTooLong: 'Notatka może mieć najwyżej 200 znaków.',
      saveFailed: 'Nie udało się zapisać wpisu. Spróbuj ponownie.',
    },
  },
  components: {
    addWeightDialog: {
      title: 'Dodaj wagę',
      date: 'Data',
      replaces: 'Masz już wagę {{weight}} z tego dnia. Zapisanie ją zastąpi.',
      checkFailed: 'Nie udało się sprawdzić tej daty.',
      errors: {
        dateInvalid: 'Wybierz datę.',
        dateInFuture: 'Data nie może być późniejsza niż dzisiaj.',
      },
    },
    entryFields: {
      weight: 'Waga',
      kg: 'kg',
      note: 'Notatka (opcjonalnie)',
    },
    noWeightsYet: {
      message: 'Nie ma jeszcze żadnej wagi. Dodaj pierwszą.',
    },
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
    loadFailed: 'Nie udało się wczytać wykresu.',
    periodButtons: {
      label: 'Okres',
      periods: {
        '1M': '1M',
        '3M': '3M',
        '6M': '6M',
        '1Y': '1R',
        All: 'Wszystko',
      },
    },
    trendSwitch: {
      label: 'Trend',
    },
    weightChart: {
      summary: 'Wagi: {{names}}, {{dates}}. Wszystkie wartości są na karcie Wpisy.',
    },
    chartLegend: {
      label: 'Legenda',
    },
    emptyPeriod: {
      message: 'Brak wag w tym okresie.',
    },
    entryCards: {
      label: 'Statystyki',
    },
    entryCardHeader: {
      dexNumber: 'Nr {{number}}',
      you: 'Ty',
    },
    entryCard: {
      changeIn: {
        '1M': 'w 1M',
        '3M': 'w 3M',
        '6M': 'w 6M',
        '1Y': 'w 1R',
        All: 'łącznie',
      },
      averagePerMonth: 'Średnio na miesiąc',
      lowest: 'Najniższa',
      highest: 'Najwyższa',
    },
    emptyEntryCard: {
      message: 'Brak wpisów w tym okresie',
    },
    noWeightsYetEntryCard: {
      message: 'Nie ma jeszcze żadnej wagi',
    },
    lastWeighIn: {
      label: 'Ostatnie ważenie',
    },
  },
  entries: {
    title: 'Wpisy',
    loadFailed: 'Nie udało się wczytać wpisów.',
    usersLoadFailed: 'Nie udało się wczytać, kto jeszcze ma wpisy.',
    userPicker: {
      label: 'Czyje wpisy',
      you: '{{username}} (Ty)',
    },
    emptyEntries: {
      message: 'Brak wpisów',
    },
    entryTableHead: {
      date: 'Data',
      weight: 'Waga',
      change: 'Zmiana',
      note: 'Notatka',
    },
    entryTable: {
      delete: 'Usuń',
    },
    editableWeightCell: {
      label: 'Waga z dnia {{date}}',
    },
    editableNoteCell: {
      label: 'Notatka z dnia {{date}}',
    },
    deleteEntryButton: {
      label: 'Usuń wpis z dnia {{date}}',
    },
    mobileEditEntrySheet: {
      title: 'Edytuj wpis',
      delete: 'Usuń',
    },
    entriesNotice: {
      deleted: 'Usunięto wpis z dnia {{date}}.',
      deleteFailed: 'Nie udało się usunąć wpisu. Spróbuj ponownie.',
      undoFailed: 'Nie udało się przywrócić wpisu.',
    },
  },
} as const satisfies Translation<typeof en>;
