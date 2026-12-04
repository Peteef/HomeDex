const DRAFT_KEY_PREFIX = 'plant-assistant.';
const DRAFT_LIFETIME_MS = 5 * 60_000;

export interface FormDraft<Values> {
  read(basis: string): Values | null;
  save(values: Values, basis: string): void;
  clear(): void;
}

export interface DraftValues<Values> {
  isValues: (values: unknown) => values is Values;
  withoutPhoto: (values: Values) => Values;
}

interface StoredDraft {
  savedAt: number;
  basis: string;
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
  'basis' in draft &&
  typeof draft.basis === 'string' &&
  'values' in draft;

const isExpired = (draft: StoredDraft): boolean => Date.now() - draft.savedAt >= DRAFT_LIFETIME_MS;

const isFreshDraft = (text: string | null): boolean => {
  const draft = text === null ? null : parsed(text);

  return isStoredDraft(draft) && !isExpired(draft);
};

const draftKeys = (storage: Storage): string[] =>
  Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter(
    (key): key is string => key?.startsWith(DRAFT_KEY_PREFIX) === true,
  );

export const removeExpiredDrafts = (): void => {
  withStorage((storage) => {
    draftKeys(storage)
      .filter((key) => !isFreshDraft(storage.getItem(key)))
      .forEach((key) => {
        storage.removeItem(key);
      });
  }, undefined);
};

// The basis is what the form was opened on. A draft is for that basis only, so it never restores
// over other values, such as another plant that got the same id.
export const formDraft = <Values>(
  name: string,
  { isValues, withoutPhoto }: DraftValues<Values>,
): FormDraft<Values> => {
  const key = `${DRAFT_KEY_PREFIX}${name}`;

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
  const save = (values: Values, basis: string): void => {
    const savedAt = Date.now();

    const saved =
      store({ savedAt, basis, values }) || store({ savedAt, basis, values: withoutPhoto(values) });

    if (!saved) {
      clear();
    }
  };

  const read = (basis: string): Values | null => {
    const text = withStorage((storage) => storage.getItem(key), null);

    if (text === null) {
      return null;
    }

    const draft = parsed(text);

    if (
      !isStoredDraft(draft) ||
      isExpired(draft) ||
      draft.basis !== basis ||
      !isValues(draft.values)
    ) {
      clear();
      return null;
    }

    return draft.values;
  };

  return {
    read,
    save,
    clear,
  };
};
