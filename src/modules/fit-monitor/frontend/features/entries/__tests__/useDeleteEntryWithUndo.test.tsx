import { fakeApi, ok, status, withProviders } from '#platform/frontend/testing';
import type { FakeResponse } from '#platform/frontend/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ALEX, NEWEST, OLDEST, ROUTES, TODAY } from '../../../../shared/__tests__/fixtures.ts';
import type { Entry } from '../../../../shared/api.ts';
import { useDeleteEntryWithUndo, useEntries, YOU } from '../index.ts';

const wrapper = ({ children }: { children: ReactNode }) => withProviders(children);

const renderDeletion = (routes: Parameters<typeof fakeApi>[0]) => {
  const api = fakeApi({
    [ROUTES.ownEntries]: ok({ today: TODAY, user: ALEX, entries: [] }),
    ...routes,
  });

  const { result } = renderHook(useDeleteEntryWithUndo, { wrapper });
  return {
    api,
    result,
  };
};

describe('useDeleteEntryWithUndo', () => {
  it('should show no notice before a delete', () => {
    // When
    const { result } = renderDeletion({});

    // Then
    expect(result.current.notice).toBeNull();
    expect(result.current.canUndo).toBe(false);
  });

  it('should delete and show the notice with undo', async () => {
    // Given
    const { api, result } = renderDeletion({ [ROUTES.deleteNewest]: { status: 204 } });

    // When
    await act(() => result.current.delete(NEWEST));

    // Then
    expect(api.callsTo(ROUTES.deleteNewest)).toHaveLength(1);

    expect(result.current.notice).toEqual({
      kind: 'deleted',
      entry: { date: '2026-12-08', weightKg: 112.4, note: 'After the run' },
      listedBefore: expect.any(Number) as number,
    });

    expect(result.current.canUndo).toBe(true);
  });

  it('should write the same values back when undone', async () => {
    // Given
    const { api, result } = renderDeletion({
      [ROUTES.deleteNewest]: { status: 204 },
      [ROUTES.putNewest]: { status: 204 },
    });

    await act(() => result.current.delete(NEWEST));

    // When
    act(() => {
      result.current.undo();
    });

    // Then
    await waitFor(() => {
      expect(result.current.notice).toBeNull();
    });

    expect(api.callsTo(ROUTES.putNewest)[0]?.body).toEqual({
      weightKg: 112.4,
      note: 'After the run',
    });
  });

  it('should show the failure without undo when the delete fails', async () => {
    // Given
    const { result } = renderDeletion({ [ROUTES.deleteNewest]: status(500) });

    // When
    await act(() => result.current.delete(NEWEST));

    // Then
    expect(result.current.notice).toEqual({ kind: 'deleteFailed' });
    expect(result.current.canUndo).toBe(false);
  });

  it('should show the failure without undo when the undo fails', async () => {
    // Given
    const { result } = renderDeletion({
      [ROUTES.deleteNewest]: { status: 204 },
      [ROUTES.putNewest]: status(500),
    });

    await act(() => result.current.delete(NEWEST));

    // When
    act(() => {
      result.current.undo();
    });

    // Then
    await waitFor(() => {
      expect(result.current.notice).toEqual({ kind: 'undoFailed' });
    });

    expect(result.current.canUndo).toBe(false);
  });

  it('should send nothing when there is no delete to undo', () => {
    // Given
    const { api, result } = renderDeletion({ [ROUTES.putNewest]: { status: 204 } });

    // When
    act(() => {
      result.current.undo();
    });

    // Then
    expect(api.callsTo(ROUTES.putNewest)).toHaveLength(0);
  });

  it('should show the notice of the last delete when two deletes overlap', async () => {
    // Given
    const finishes: (() => void)[] = [];

    const pending = () =>
      new Promise<FakeResponse>((resolve) => {
        finishes.push(() => {
          resolve({ status: 204 });
        });
      });

    const { result } = renderDeletion({
      [ROUTES.deleteNewest]: pending,
      'DELETE /api/m/fit-monitor/entries/2026-12-01': pending,
    });

    let deletes: Promise<void>[] = [];

    act(() => {
      deletes = [result.current.delete(NEWEST), result.current.delete(OLDEST)];
    });

    await waitFor(() => {
      expect(finishes).toHaveLength(2);
    });

    // When
    await act(async () => {
      finishes[0]?.();
      await deletes[0];
      finishes[1]?.();
      await deletes[1];
    });

    // Then
    expect(result.current.notice).toEqual({
      kind: 'deleted',
      entry: { date: '2026-12-01', weightKg: 112.8, note: null },
      listedBefore: expect.any(Number) as number,
    });
  });

  it('should show that it undoes while the restore is pending', async () => {
    // Given
    const { result } = renderDeletion({
      [ROUTES.deleteNewest]: { status: 204 },
      [ROUTES.putNewest]: () => new Promise<FakeResponse>(vi.fn()),
    });

    await act(() => result.current.delete(NEWEST));

    // When
    act(() => {
      result.current.undo();
    });

    // Then
    await waitFor(() => {
      expect(result.current.undoing).toBe(true);
    });

    expect(result.current.canUndo).toBe(true);
  });

  it('should close the notice when a new entry is saved on the deleted date', async () => {
    // Given
    let entries: Entry[] = [];

    const { result, api } = renderDeletion({
      [ROUTES.ownEntries]: () => ok({ today: TODAY, user: ALEX, entries }),
      [ROUTES.deleteNewest]: { status: 204 },
    });

    await act(() => result.current.delete(NEWEST));
    expect(result.current.canUndo).toBe(true);

    // When
    entries = [{ ...NEWEST, weightKg: 111 }];
    window.dispatchEvent(new Event('focus'));

    // Then
    await waitFor(() => {
      expect(result.current.notice).toBeNull();
    });

    expect(result.current.canUndo).toBe(false);
    expect(api.callsTo(ROUTES.putNewest)).toHaveLength(0);

    // When
    const loadsBefore = api.callsTo(ROUTES.ownEntries).length;
    entries = [];
    window.dispatchEvent(new Event('focus'));

    // Then
    await waitFor(() => {
      expect(api.callsTo(ROUTES.ownEntries).length).toBeGreaterThan(loadsBefore);
    });

    expect(result.current.notice).toBeNull();
  });

  it('should show that a save failed', () => {
    // Given
    const { result } = renderDeletion({});

    // When
    act(() => {
      result.current.showSaveFailed();
    });

    // Then
    expect(result.current.notice).toEqual({ kind: 'saveFailed' });
    expect(result.current.canUndo).toBe(false);
  });

  it('should keep the notice when the refresh after the delete fails', async () => {
    // Given
    let refreshFails = false;

    fakeApi({
      [ROUTES.ownEntries]: () =>
        refreshFails ? status(500) : ok({ today: TODAY, user: ALEX, entries: [NEWEST] }),
      [ROUTES.deleteNewest]: () => {
        refreshFails = true;
        return { status: 204 };
      },
    });

    const { result: hooks } = renderHook(
      () => ({
        deletion: useDeleteEntryWithUndo(),
        entries: useEntries(YOU),
      }),
      { wrapper },
    );

    await waitFor(() => {
      expect(hooks.current.entries.data).toBeDefined();
    });

    // When
    await act(() => hooks.current.deletion.delete(NEWEST));

    // Then
    expect(hooks.current.entries.isError).toBe(true);
    expect(hooks.current.deletion.canUndo).toBe(true);

    expect(hooks.current.deletion.notice).toEqual({
      kind: 'deleted',
      entry: { date: '2026-12-08', weightKg: 112.4, note: 'After the run' },
      listedBefore: expect.any(Number) as number,
    });
  });

  it('should keep the notice while the refresh after a restore runs, then close it', async () => {
    // Given
    let entries: Entry[] = [];
    let finishRefresh: () => void = vi.fn();

    const { result } = renderDeletion({
      [ROUTES.ownEntries]: () =>
        entries.length === 0
          ? ok({ today: TODAY, user: ALEX, entries })
          : new Promise<FakeResponse>((resolve) => {
              finishRefresh = () => {
                resolve(ok({ today: TODAY, user: ALEX, entries }));
              };
            }),
      [ROUTES.deleteNewest]: { status: 204 },
      [ROUTES.putNewest]: () => {
        entries = [NEWEST];
        return { status: 204 };
      },
    });

    await act(() => result.current.delete(NEWEST));

    // When
    act(() => {
      result.current.undo();
    });

    // Then
    await waitFor(() => {
      expect(result.current.undoing).toBe(true);
    });

    expect(result.current.notice?.kind).toBe('deleted');

    // When
    finishRefresh();

    // Then
    await waitFor(() => {
      expect(result.current.notice).toBeNull();
    });
  });
});
