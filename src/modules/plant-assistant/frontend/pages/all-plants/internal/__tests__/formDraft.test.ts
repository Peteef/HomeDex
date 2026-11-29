import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlantFormValues } from '../../types.ts';
import { formDraft } from '../formDraft.ts';

const KEY = 'plant-assistant.add-plant-draft';
const draft = formDraft(KEY);
const SAVED_AT = Date.UTC(2026, 10, 20, 12, 0, 0);

const VALUES: PlantFormValues = {
  name: 'Oddish',
  description: 'Likes shade.',
  tags: ['Salon'],
  tagDraft: 'Balc',
  summerIntervalDays: '5',
  winterIntervalDays: '',
  photo: { kind: 'replace', jpeg: '/9j/AAAA' },
};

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
};

describe('formDraft', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('should give back a draft saved less than 5 minutes ago', () => {
    // Given
    vi.useFakeTimers({ now: SAVED_AT });
    draft.save(VALUES);

    // When
    vi.setSystemTime(SAVED_AT + 4 * 60_000 + 59_000);

    // Then
    expect(draft.read()).toEqual(VALUES);
  });

  it('should keep the draft for 5 minutes after its last change', () => {
    // Given
    vi.useFakeTimers({ now: SAVED_AT });
    draft.save(VALUES);
    vi.setSystemTime(SAVED_AT + 3 * 60_000);
    draft.save({ ...VALUES, name: 'Gloom' });

    // When
    vi.setSystemTime(SAVED_AT + 7 * 60_000);

    // Then
    expect(draft.read()).toEqual({ ...VALUES, name: 'Gloom' });
  });

  it('should drop a draft older than 5 minutes', () => {
    // Given
    vi.useFakeTimers({ now: SAVED_AT });
    draft.save(VALUES);
    vi.setSystemTime(SAVED_AT + 5 * 60_000);

    // When
    const restored = draft.read();

    // Then
    expect(restored).toBeNull();
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it('should give nothing when there is no draft', () => {
    // When / Then
    expect(draft.read()).toBeNull();
  });

  it('should keep each draft under its own key', () => {
    // Given
    draft.save(VALUES);

    // When / Then
    expect(formDraft('plant-assistant.edit-plant-draft.1').read()).toBeNull();
  });

  it('should give nothing once the draft is removed', () => {
    // Given
    draft.save(VALUES);

    // When
    draft.clear();

    // Then
    expect(draft.read()).toBeNull();
  });

  it('should save without the photo when the storage is full', () => {
    // Given
    fullStorage();

    // When
    draft.save(VALUES);

    // Then
    expect(draft.read()).toEqual({ ...VALUES, photo: { kind: 'keep' } });
  });

  it('should keep no draft when even the text does not fit', () => {
    // Given
    draft.save(VALUES);

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });

    // When
    draft.save({ ...VALUES, name: 'Gloom' });

    // Then
    expect(draft.read()).toBeNull();
  });

  it('should work without a draft when the storage throws', () => {
    // Given
    blockStorage();

    // When
    draft.save(VALUES);
    draft.clear();

    // Then
    expect(draft.read()).toBeNull();
  });

  it.each([
    ['text that is not JSON', '{"savedAt":'],
    ['JSON without a time', '{"values":{}}'],
    ['JSON without values', `{"savedAt":${String(SAVED_AT)}}`],
  ])('should drop a draft it cannot read when it is %s', (_case, stored) => {
    // Given
    vi.useFakeTimers({ now: SAVED_AT });
    sessionStorage.setItem(KEY, stored);

    // When
    const restored = draft.read();

    // Then
    expect(restored).toBeNull();
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });
});
