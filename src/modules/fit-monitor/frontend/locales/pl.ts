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
      choosePartner: 'Wybierz partnera',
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
      changePerMonth: 'Zmiana na miesiąc',
      lowest: 'Najniższa',
      highest: 'Najwyższa',
    },
    emptyEntryCard: {
      message: 'Brak wag w tym okresie',
    },
    lastWeighIn: {
      label: 'Ostatnie ważenie',
    },
    partnerPicker: {
      label: 'Partnerzy',
      noPartner: 'Bez partnera',
      saveFailed: 'Nie udało się zapisać partnera. Spróbuj ponownie.',
    },
    partnerChoice: {
      label: 'Partner {{slot}}',
    },
    noPartnerArt: {
      message: 'Brak grafik partnerów.',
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
    importCsv: 'Importuj CSV',
    exportCsv: 'Eksportuj CSV',
    importDialog: {
      title: 'Importuj CSV',
    },
    importFileStep: {
      help: 'Plik potrzebuje kolumn „date” i „weight”, a kolumna „note” jest opcjonalna. Inne kolumny są pomijane. Wiersz z datą, dla której jest już wpis, zastępuje ten wpis.',
      choose: 'Wybierz plik CSV',
      refusals: {
        tooLarge: 'Plik jest większy niż 1 MB.',
        tooManyRows: 'Plik ma więcej niż 5000 wierszy.',
        unreadable: 'Nie udało się odczytać pliku.',
      },
    },
    importPreview: {
      added_one: '{{count}} nowy wpis',
      added_few: '{{count}} nowe wpisy',
      added_many: '{{count}} nowych wpisów',
      added_other: '{{count}} nowego wpisu',
      replaced_one: '{{count}} zastąpi istniejący wpis',
      replaced_few: '{{count}} zastąpią istniejące wpisy',
      replaced_many: '{{count}} zastąpi istniejące wpisy',
      replaced_other: '{{count}} zastąpi istniejące wpisy',
      unchanged_one: '{{count}} bez zmian',
      unchanged_few: '{{count}} bez zmian',
      unchanged_many: '{{count}} bez zmian',
      unchanged_other: '{{count}} bez zmian',
      errors_one: '{{count}} wiersz z błędem',
      errors_few: '{{count}} wiersze z błędami',
      errors_many: '{{count}} wierszy z błędami',
      errors_other: '{{count}} wiersza z błędami',
      noRows: 'Plik nie ma wierszy.',
      errorRow: 'Wiersz {{row}}: {{reason}}',
      reasons: {
        missingColumn: 'brak kolumny „date” lub „weight”',
        badRow: 'wiersz ma nadmiarowe komórki lub błędny cudzysłów',
        badDate: 'data nie ma postaci 2026-12-08',
        futureDate: 'data jest późniejsza niż dzisiaj',
        badWeight: 'waga nie jest liczbą taką jak 72,5',
        outOfRange: 'waga jest poza zakresem 20–300 kg',
        noteTooLong: 'notatka ma ponad 200 znaków',
        repeatedDate: 'ta data jest już we wcześniejszym wierszu',
      },
      import: 'Importuj',
      importing: 'Importowanie…',
      nothingToImport: 'Nie ma nic do zaimportowania.',
      importFailed: 'Nie udało się zaimportować. Spróbuj ponownie.',
    },
    importResult: {
      summary: 'Dodano: {{added}}, zastąpiono: {{replaced}}.',
      close: 'Zamknij',
    },
  },
} as const satisfies Translation<typeof en>;
