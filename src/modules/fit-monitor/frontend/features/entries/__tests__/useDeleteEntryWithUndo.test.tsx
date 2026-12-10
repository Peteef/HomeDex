import { fakeApi, ok, status, withProviders } from '#platform/frontend/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { ALEX, NEWEST, ROUTES, TODAY } from '../../../../shared/__tests__/fixtures.ts';
import { useDeleteEntryWithUndo } from '../index.ts';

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
});
