import { fakeApi, ok, status, withProviders } from '#platform/frontend/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import {
  ALEX,
  NEWEST,
  OLDEST,
  ROUTES,
  STATUS,
  TODAY,
} from '../../../../shared/__tests__/fixtures.ts';
import { useAddWeightForm } from '../index.ts';

const wrapper = ({ children }: { children: ReactNode }) => withProviders(children);

const loadedRoutes = {
  [ROUTES.status]: ok(STATUS),
  [ROUTES.ownEntries]: ok({ today: TODAY, user: ALEX, entries: [NEWEST, OLDEST] }),
};

const openForm = async (routes: Parameters<typeof fakeApi>[0] = {}) => {
  const api = fakeApi({ ...loadedRoutes, ...routes });
  const { result } = renderHook(useAddWeightForm, { wrapper });

  await waitFor(() => {
    expect(result.current.values.date).toBe(TODAY);
  });

  act(() => {
    result.current.open();
  });

  return {
    api,
    result,
  };
};

describe('useAddWeightForm', () => {
  it('should be closed at first', () => {
    // Given
    fakeApi(loadedRoutes);

    // When
    const { result } = renderHook(useAddWeightForm, { wrapper });

    // Then
    expect(result.current.isOpen).toBe(false);
  });

  it('should default the date to today from the status', async () => {
    // When
    const { result } = await openForm();

    // Then
    expect(result.current.isOpen).toBe(true);
    expect(result.current.values).toEqual({ date: '2026-12-08', weight: '', note: '' });
    expect(result.current.dateLimits).toEqual({ max: '2026-12-08' });
  });

  it('should start on today once the status loads after the form opened', async () => {
    // Given
    fakeApi(loadedRoutes);
    const { result } = renderHook(useAddWeightForm, { wrapper });

    // When
    act(() => {
      result.current.open();
    });

    // Then
    expect(result.current.values.date).toBe('');
    expect(result.current.dateLimits).toEqual({});

    await waitFor(() => {
      expect(result.current.values.date).toBe('2026-12-08');
    });
  });

  it('should warn when the date already has your entry', async () => {
    // Given
    const { result } = await openForm();

    await waitFor(() => {
      expect(result.current.replacedWeightKg).toBe(112.4);
    });

    // When
    act(() => {
      result.current.change('date', '2026-12-01');
    });

    // Then
    expect(result.current.replacedWeightKg).toBe(112.8);
  });

  it('should not warn when the date has no entry of yours', async () => {
    // Given
    const { result } = await openForm();

    // When
    act(() => {
      result.current.change('date', '2026-12-05');
    });

    // Then
    expect(result.current.replacedWeightKg).toBeNull();
  });

  it('should show no errors before the first save', async () => {
    // Given
    const { result } = await openForm();

    // When
    act(() => {
      result.current.change('weight', '1000');
    });

    // Then
    expect(result.current.errors).toEqual({});
  });

  it('should accept a comma decimal', async () => {
    // Given
    const { api, result } = await openForm({ [ROUTES.putNewest]: { status: 204 } });

    act(() => {
      result.current.change('weight', '112,4');
    });

    // When
    act(() => {
      result.current.save();
    });

    // Then
    await waitFor(() => {
      expect(api.callsTo(ROUTES.putNewest)[0]?.body).toEqual({ weightKg: 112.4, note: null });
    });
  });

  it('should give weightOutOfRange when the weight is 300.1', async () => {
    // Given
    const { api, result } = await openForm({ [ROUTES.putNewest]: { status: 204 } });

    act(() => {
      result.current.change('weight', '300.1');
    });

    // When
    act(() => {
      result.current.save();
    });

    // Then
    expect(result.current.errors).toEqual({ weight: 'weightOutOfRange' });
    expect(result.current.isOpen).toBe(true);
    expect(api.callsTo(ROUTES.putNewest)).toHaveLength(0);
  });

  it('should give dateInFuture when the date is after today', async () => {
    // Given
    const { result } = await openForm();

    act(() => {
      result.current.change('date', '2026-12-09');
      result.current.change('weight', '80');
    });

    // When
    act(() => {
      result.current.save();
    });

    // Then
    expect(result.current.errors).toEqual({ date: 'dateInFuture' });
    expect(result.current.isOpen).toBe(true);
  });

  it('should clear an error once the field is fixed', async () => {
    // Given
    const { result } = await openForm();

    act(() => {
      result.current.save();
    });

    expect(result.current.errors).toEqual({ weight: 'weightInvalid' });

    // When
    act(() => {
      result.current.change('weight', '80');
    });

    // Then
    expect(result.current.errors).toEqual({});
  });

  it('should save and close when the values are valid', async () => {
    // Given
    const { api, result } = await openForm({
      'PUT /api/m/fit-monitor/entries/2026-12-05': { status: 204 },
    });

    act(() => {
      result.current.change('date', '2026-12-05');
      result.current.change('weight', '80.5');
      result.current.change('note', ' Gym ');
    });

    // When
    act(() => {
      result.current.save();
    });

    // Then
    await waitFor(() => {
      expect(result.current.isOpen).toBe(false);
    });

    expect(api.callsTo('PUT /api/m/fit-monitor/entries/2026-12-05')[0]?.body).toEqual({
      weightKg: 80.5,
      note: 'Gym',
    });
  });

  it('should keep the values and give saveFailed when the save fails', async () => {
    // Given
    const { result } = await openForm({ [ROUTES.putNewest]: status(500) });

    act(() => {
      result.current.change('weight', '112.0');
      result.current.change('note', 'Gym');
    });

    // When
    act(() => {
      result.current.save();
    });

    // Then
    await waitFor(() => {
      expect(result.current.errors).toEqual({ save: 'saveFailed' });
    });

    expect(result.current.isOpen).toBe(true);
    expect(result.current.values).toEqual({ date: '2026-12-08', weight: '112.0', note: 'Gym' });
  });

  it('should start empty and without a failure when opened again', async () => {
    // Given
    const { result } = await openForm({ [ROUTES.putNewest]: status(500) });

    act(() => {
      result.current.change('weight', '112.0');
    });

    act(() => {
      result.current.save();
    });

    await waitFor(() => {
      expect(result.current.errors).toEqual({ save: 'saveFailed' });
    });

    act(() => {
      result.current.close();
    });

    // When
    act(() => {
      result.current.open();
    });

    // Then
    expect(result.current.values).toEqual({ date: '2026-12-08', weight: '', note: '' });
    expect(result.current.errors).toEqual({});
  });
});
