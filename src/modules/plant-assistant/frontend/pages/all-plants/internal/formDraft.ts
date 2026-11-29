import type { PhotoChoice, PlantFormValues } from '../types.ts';

const DRAFT_LIFETIME_MS = 5 * 60_000;

const NO_NEW_PHOTO: PhotoChoice = { kind: 'keep' };

export interface FormDraft<Values extends PlantFormValues> {
  read(): Values | null;
  save(values: Values): void;
  clear(): void;
}

interface StoredDraft {
  savedAt: number;
  values: unknown;
}

// Storage can be blocked (for example in a private window) or full. The form then works without
// a draft.
const withStorage = <T>(access: (storage: Storage) => T, fallback: T): T => {
  try {
    return access(sessionStorage);
  } catch {
    return fallback;
  }
};

const parsed = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const isStoredDraft = (draft: unknown): draft is StoredDraft =>
  typeof draft === 'object' &&
  draft !== null &&
  'savedAt' in draft &&
  typeof draft.savedAt === 'number' &&
  'values' in draft &&
  typeof draft.values === 'object' &&
  draft.values !== null;

export const formDraft = <Values extends PlantFormValues>(key: string): FormDraft<Values> => {
  const store = (draft: StoredDraft): boolean =>
    withStorage((storage) => {
      storage.setItem(key, JSON.stringify(draft));
      return true;
    }, false);

  const clear = (): void => {
    withStorage((storage) => {
      storage.removeItem(key);
    }, undefined);
  };

  // A photo can take more room than the storage has left, so the draft then keeps the text alone.
  const save = (values: Values): void => {
    const savedAt = Date.now();

    const saved =
      store({ savedAt, values }) || store({ savedAt, values: { ...values, photo: NO_NEW_PHOTO } });

    if (!saved) {
      clear();
    }
  };

  const read = (): Values | null => {
    const text = withStorage((storage) => storage.getItem(key), null);

    if (text === null) {
      return null;
    }

    const draft = parsed(text);

    if (!isStoredDraft(draft) || Date.now() - draft.savedAt >= DRAFT_LIFETIME_MS) {
      clear();
      return null;
    }

    // Only this form writes the key, in this browser tab, so the values have its shape.
    return draft.values as Values;
  };

  return {
    read,
    save,
    clear,
  };
};
