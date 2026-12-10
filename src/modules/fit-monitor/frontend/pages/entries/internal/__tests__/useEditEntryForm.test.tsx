import { fakeApi, status, withProviders } from '#platform/frontend/testing';
import type { FakeResponse } from '#platform/frontend/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import i18next from 'i18next';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { NEWEST, OLDEST, ROUTES } from '../../../../../shared/__tests__/fixtures.ts';
import { useEditEntryForm } from '../useEditEntryForm.ts';

const wrapper = ({ children }: { children: ReactNode }) => withProviders(children);

const openNewest = (routes: Parameters<typeof fakeApi>[0] = {}) => {
  const api = fakeApi(routes);
  const { result } = renderHook(useEditEntryForm, { wrapper });

  act(() => {
    result.current.open(NEWEST);
  });

  return {
    api,
    result,
  };
};

describe('useEditEntryForm', () => {
  it('should be closed at first', () => {
    // When
    const { result } = renderHook(useEditEntryForm, { wrapper });

    // Then
    expect(result.current.form).toBeNull();
  });

  it('should open with the weight and the note of the entry', () => {
    // When
    const { result } = openNewest();

    // Then
    expect(result.current.form).toEqual({
      entry: NEWEST,
      weight: '112.4',
      note: 'After the run',
      submitted: false,
    });

    expect(result.current.errors).toEqual({});
  });

  it('should open an entry without a note with an empty note', () => {
    // Given
    fakeApi({});
    const { result } = renderHook(useEditEntryForm, { wrapper });

    // When
    act(() => {
      result.current.open(OLDEST);
    });

    // Then
    expect(result.current.form?.note).toBe('');
  });

  it('should open with the weight in the current language', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    const { result } = openNewest();

    // Then
    expect(result.current.form?.weight).toBe('112,4');
  });

  it('should save the changes at the date of the entry and close', async () => {
    // Given
    const { api, result } = openNewest({ [ROUTES.putNewest]: { status: 204 } });

    act(() => {
      result.current.change('weight', '111,9');
      result.current.change('note', '');
    });

    // When
    act(() => {
      result.current.save();
    });

    // Then
    await waitFor(() => {
      expect(result.current.form).toBeNull();
    });

    expect(api.callsTo(ROUTES.putNewest)[0]?.body).toEqual({ weightKg: 111.9, note: null });
  });

  it('should keep the sheet open with the errors when a value is invalid', () => {
    // Given
    const { api, result } = openNewest({ [ROUTES.putNewest]: { status: 204 } });

    act(() => {
      result.current.change('weight', '19');
    });

    // When
    act(() => {
      result.current.save();
    });

    // Then
    expect(result.current.errors).toEqual({ weight: 'weightOutOfRange' });
    expect(result.current.form?.submitted).toBe(true);
    expect(api.callsTo(ROUTES.putNewest)).toHaveLength(0);
  });

  it('should keep the values and give saveFailed when the save fails', async () => {
    // Given
    const { result } = openNewest({ [ROUTES.putNewest]: status(500) });

    act(() => {
      result.current.change('weight', '111');
    });

    // When
    act(() => {
      result.current.save();
    });

    // Then
    await waitFor(() => {
      expect(result.current.errors).toEqual({ save: 'saveFailed' });
    });

    expect(result.current.form?.weight).toBe('111');
  });

  it('should close without saving', () => {
    // Given
    const { api, result } = openNewest({ [ROUTES.putNewest]: { status: 204 } });

    // When
    act(() => {
      result.current.close();
    });

    // Then
    expect(result.current.form).toBeNull();
    expect(api.calls).toHaveLength(0);
  });

  it('should stay open when closed during a save', async () => {
    // Given
    const { result } = openNewest({
      [ROUTES.putNewest]: () => new Promise<FakeResponse>(vi.fn()),
    });

    act(() => {
      result.current.save();
    });

    await waitFor(() => {
      expect(result.current.saving).toBe(true);
    });

    // When
    act(() => {
      result.current.close();
    });

    // Then
    expect(result.current.form).not.toBeNull();
  });

  it('should drop an old save failure when the next save finds a field error', async () => {
    // Given
    const { result } = openNewest({ [ROUTES.putNewest]: status(500) });

    act(() => {
      result.current.save();
    });

    await waitFor(() => {
      expect(result.current.errors).toEqual({ save: 'saveFailed' });
    });

    act(() => {
      result.current.change('weight', 'heavy');
    });

    // When
    act(() => {
      result.current.save();
    });

    // Then
    expect(result.current.errors).toEqual({ weight: 'weightInvalid' });
  });
});
