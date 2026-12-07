import { afterEach, describe, expect, it, vi } from 'vitest';
import { formDraft, removeExpiredDrafts } from '../formDraft.ts';

interface NoteValues {
  text: string;
  photo: string | null;
}

const isNoteValues = (values: unknown): values is NoteValues =>
  typeof values === 'object' &&
  values !== null &&
  'text' in values &&
  typeof values.text === 'string' &&
  'photo' in values &&
  (values.photo === null || typeof values.photo === 'string');

const withoutPhoto = (values: NoteValues): NoteValues => ({
  ...values,
  photo: null,
});

const KEY = 'plant-assistant.note-draft';
const draft = formDraft('note-draft', { isValues: isNoteValues, withoutPhoto });
const BASIS = '2026-11-20';
const SAVED_AT = Date.UTC(2026, 10, 20, 12, 0, 0);
const VALUES: NoteValues = { text: 'Likes shade.', photo: '/9j/AAAA' };

const fullStorage = () => {
  const setItem = sessionStorage.setItem.bind(sessionStorage);

  vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key, value) => {
    if (value.includes('/9j/')) {
      throw new DOMException('Full', 'QuotaExceededError');
    }

    setItem(key, value);
  });
};

const blockStorage = () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });

  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });

  vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
    throw new Error('blocked');
  });

  vi.spyOn(Storage.prototype, 'key').mockImplementation(() => {
    throw new Error('blocked');
  });
};

describe('formDraft', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('formDraft', () => {
    it('should give back a draft saved less than 5 minutes ago', () => {
      // Given
      vi.useFakeTimers({ now: SAVED_AT });
      draft.save(VALUES, BASIS);

      // When
      vi.setSystemTime(SAVED_AT + 4 * 60_000 + 59_000);

      // Then
      expect(draft.read(BASIS)).toEqual({ text: 'Likes shade.', photo: '/9j/AAAA' });
    });

    it('should keep the draft for 5 minutes after its last change', () => {
      // Given
      vi.useFakeTimers({ now: SAVED_AT });
      draft.save(VALUES, BASIS);
      vi.setSystemTime(SAVED_AT + 3 * 60_000);
      draft.save({ ...VALUES, text: 'Likes sun.' }, BASIS);

      // When
      vi.setSystemTime(SAVED_AT + 7 * 60_000);

      // Then
      expect(draft.read(BASIS)).toEqual({ text: 'Likes sun.', photo: '/9j/AAAA' });
    });

    it('should drop a draft older than 5 minutes', () => {
      // Given
      vi.useFakeTimers({ now: SAVED_AT });
      draft.save(VALUES, BASIS);
      vi.setSystemTime(SAVED_AT + 5 * 60_000);

      // When
      const restored = draft.read(BASIS);

      // Then
      expect(restored).toBeNull();
      expect(sessionStorage.getItem(KEY)).toBeNull();
    });

    it('should restore the draft when the basis is the same', () => {
      // Given
      draft.save(VALUES, BASIS);

      // When
      const restored = draft.read('2026-11-20');

      // Then
      expect(restored).toEqual({ text: 'Likes shade.', photo: '/9j/AAAA' });
    });

    it('should drop the draft when the basis differs', () => {
      // Given
      draft.save(VALUES, BASIS);

      // When
      const restored = draft.read('2026-11-21');

      // Then
      expect(restored).toBeNull();
      expect(sessionStorage.getItem(KEY)).toBeNull();
    });

    it('should drop the draft when its values have another shape', () => {
      // Given
      vi.useFakeTimers({ now: SAVED_AT });

      sessionStorage.setItem(
        KEY,
        JSON.stringify({ savedAt: SAVED_AT, basis: BASIS, values: { text: 7, photo: null } }),
      );

      // When
      const restored = draft.read(BASIS);

      // Then
      expect(restored).toBeNull();
      expect(sessionStorage.getItem(KEY)).toBeNull();
    });

    it('should give nothing when there is no draft', () => {
      // When / Then
      expect(draft.read(BASIS)).toBeNull();
    });

    it('should keep each draft under its own key', () => {
      // Given
      draft.save(VALUES, BASIS);

      // When
      const other = formDraft('other-draft', { isValues: isNoteValues, withoutPhoto });

      // Then
      expect(other.read(BASIS)).toBeNull();
      expect(draft.read(BASIS)).toEqual({ text: 'Likes shade.', photo: '/9j/AAAA' });
    });

    it('should give nothing once the draft is removed', () => {
      // Given
      draft.save(VALUES, BASIS);

      // When
      draft.clear();

      // Then
      expect(draft.read(BASIS)).toBeNull();
    });

    it('should save without the photo when the storage is full', () => {
      // Given
      fullStorage();

      // When
      draft.save(VALUES, BASIS);

      // Then
      expect(draft.read(BASIS)).toEqual({ text: 'Likes shade.', photo: null });
    });

    it('should keep no draft when even the text does not fit', () => {
      // Given
      draft.save(VALUES, BASIS);

      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('Full', 'QuotaExceededError');
      });

      // When
      draft.save({ ...VALUES, text: 'Likes sun.' }, BASIS);

      // Then
      expect(draft.read(BASIS)).toBeNull();
    });

    it('should work without a draft when the storage throws', () => {
      // Given
      blockStorage();

      // When
      draft.save(VALUES, BASIS);
      draft.clear();

      // Then
      expect(draft.read(BASIS)).toBeNull();
    });

    it.each([
      ['text that is not JSON', '{"savedAt":'],
      ['JSON without a time', '{"basis":"2026-11-20","values":{"text":"","photo":null}}'],
      ['JSON without a basis', `{"savedAt":${String(SAVED_AT)},"values":{"text":"","photo":null}}`],
      ['JSON without values', `{"savedAt":${String(SAVED_AT)},"basis":"2026-11-20"}`],
    ])('should drop a draft it cannot read when it is %s', (_case, stored) => {
      // Given
      vi.useFakeTimers({ now: SAVED_AT });
      sessionStorage.setItem(KEY, stored);

      // When
      const restored = draft.read(BASIS);

      // Then
      expect(restored).toBeNull();
      expect(sessionStorage.getItem(KEY)).toBeNull();
    });
  });

  describe('removeExpiredDrafts', () => {
    it('should remove the expired drafts and keep the fresh ones', () => {
      // Given
      vi.useFakeTimers({ now: SAVED_AT });
      draft.save(VALUES, BASIS);
      vi.setSystemTime(SAVED_AT + 2 * 60_000);
      const fresh = formDraft('fresh-draft', { isValues: isNoteValues, withoutPhoto });
      fresh.save(VALUES, BASIS);
      vi.setSystemTime(SAVED_AT + 5 * 60_000);

      // When
      removeExpiredDrafts();

      // Then
      expect(sessionStorage.getItem(KEY)).toBeNull();
      expect(sessionStorage.getItem('plant-assistant.fresh-draft')).not.toBeNull();
    });

    it('should remove an unreadable draft', () => {
      // Given
      sessionStorage.setItem(KEY, '{"savedAt":');

      // When
      removeExpiredDrafts();

      // Then
      expect(sessionStorage.getItem(KEY)).toBeNull();
    });

    it("should keep the keys without the module's prefix", () => {
      // Given
      sessionStorage.setItem('other-module.note-draft', '{"savedAt":');

      // When
      removeExpiredDrafts();

      // Then
      expect(sessionStorage.getItem('other-module.note-draft')).toBe('{"savedAt":');
    });

    it('should do nothing when the storage is blocked', () => {
      // Given
      sessionStorage.setItem(KEY, '{"savedAt":');
      blockStorage();

      // When / Then
      expect(() => {
        removeExpiredDrafts();
      }).not.toThrow();
    });
  });
});
