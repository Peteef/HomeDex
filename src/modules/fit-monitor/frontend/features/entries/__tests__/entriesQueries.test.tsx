import { fakeApi, ok, withProviders } from '#platform/frontend/testing';
import type { FakeResponse } from '#platform/frontend/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  ALEX,
  NEWEST,
  ROBIN,
  ROBIN_ENTRY,
  ROUTES,
  STATUS,
  TODAY,
} from '../../../../shared/__tests__/fixtures.ts';
import { useStatus } from '../../status/index.ts';
import {
  useDeleteEntry,
  useEntries,
  useSaveEntry,
  useSavingDates,
  useUsers,
} from '../entriesQueries.ts';
import { YOU } from '../owner.ts';

const wrapper = ({ children }: { children: ReactNode }) => withProviders(children);

const loadedRoutes = {
  [ROUTES.ownEntries]: ok({ today: TODAY, user: ALEX, entries: [NEWEST] }),
  [ROUTES.users]: ok({ users: [ALEX, ROBIN] }),
  [ROUTES.status]: ok(STATUS),
};

describe('entries queries', () => {
  describe('useEntries', () => {
    it('should load your entries when no account is given', async () => {
      // Given
      fakeApi(loadedRoutes);

      // When
      const { result } = renderHook(() => useEntries(YOU), { wrapper });

      // Then
      await waitFor(() => {
        expect(result.current.data).toEqual({ today: TODAY, user: ALEX, entries: [NEWEST] });
      });
    });

    it('should load the entries of the given account', async () => {
      // Given
      fakeApi({ [ROUTES.robinEntries]: ok({ today: TODAY, user: ROBIN, entries: [ROBIN_ENTRY] }) });

      // When
      const { result } = renderHook(() => useEntries(2), { wrapper });

      // Then
      await waitFor(() => {
        expect(result.current.data?.entries).toEqual([ROBIN_ENTRY]);
      });
    });
  });

  describe('useUsers', () => {
    it('should load the shown users', async () => {
      // Given
      fakeApi(loadedRoutes);

      // When
      const { result } = renderHook(() => useUsers(), { wrapper });

      // Then
      await waitFor(() => {
        expect(result.current.data).toEqual({ users: [ALEX, ROBIN] });
      });
    });
  });

  describe('useSaveEntry', () => {
    it('should save the entry and then refresh every query of the module', async () => {
      // Given
      const api = fakeApi({ ...loadedRoutes, [ROUTES.putNewest]: { status: 204 } });

      const { result } = renderHook(
        () => ({
          entries: useEntries(YOU),
          users: useUsers(),
          status: useStatus(),
          save: useSaveEntry(),
        }),
        { wrapper },
      );

      await waitFor(() => {
        expect(result.current.status.data).toBeDefined();
      });

      await waitFor(() => {
        expect(result.current.entries.data).toBeDefined();
      });

      await waitFor(() => {
        expect(result.current.users.data).toBeDefined();
      });

      // When
      await act(() =>
        result.current.save.mutateAsync({ date: '2026-12-08', weightKg: 112.0, note: null }),
      );

      // Then
      expect(api.callsTo(ROUTES.putNewest)[0]?.body).toEqual({ weightKg: 112, note: null });
      expect(api.callsTo(ROUTES.ownEntries)).toHaveLength(2);
      expect(api.callsTo(ROUTES.users)).toHaveLength(2);
      expect(api.callsTo(ROUTES.status)).toHaveLength(2);
    });
  });

  describe('useDeleteEntry', () => {
    it('should delete the entry and then refresh every query of the module', async () => {
      // Given
      const api = fakeApi({ ...loadedRoutes, [ROUTES.deleteNewest]: { status: 204 } });

      const { result } = renderHook(
        () => ({
          entries: useEntries(YOU),
          status: useStatus(),
          remove: useDeleteEntry(),
        }),
        { wrapper },
      );

      await waitFor(() => {
        expect(result.current.status.data).toBeDefined();
      });

      await waitFor(() => {
        expect(result.current.entries.data).toBeDefined();
      });

      // When
      await act(() => result.current.remove.mutateAsync('2026-12-08'));

      // Then
      expect(api.callsTo(ROUTES.deleteNewest)).toHaveLength(1);
      expect(api.callsTo(ROUTES.ownEntries)).toHaveLength(2);
      expect(api.callsTo(ROUTES.status)).toHaveLength(2);
    });
  });

  describe('useSavingDates', () => {
    it('should give the dates with a save under way until the refresh after it ends', async () => {
      // Given
      let finishSave: () => void = vi.fn();
      let finishRefresh: () => void = vi.fn();
      let refreshes = 0;

      fakeApi({
        [ROUTES.ownEntries]: () => {
          refreshes += 1;

          return refreshes === 1
            ? ok({ today: TODAY, user: ALEX, entries: [NEWEST] })
            : new Promise<FakeResponse>((resolve) => {
                finishRefresh = () => {
                  resolve(ok({ today: TODAY, user: ALEX, entries: [NEWEST] }));
                };
              });
        },
        [ROUTES.putNewest]: () =>
          new Promise<FakeResponse>((resolve) => {
            finishSave = () => {
              resolve({ status: 204 });
            };
          }),
      });

      const { result } = renderHook(
        () => ({
          entries: useEntries(YOU),
          save: useSaveEntry(),
          saving: useSavingDates(),
        }),
        { wrapper },
      );

      await waitFor(() => {
        expect(result.current.entries.data).toBeDefined();
      });

      expect(result.current.saving).toEqual([]);

      // When
      act(() => {
        result.current.save.mutate({ date: '2026-12-08', weightKg: 112, note: null });
      });

      // Then
      await waitFor(() => {
        expect(result.current.saving).toEqual(['2026-12-08']);
      });

      // When
      finishSave();

      // Then
      await waitFor(() => {
        expect(refreshes).toBe(2);
      });

      expect(result.current.saving).toEqual(['2026-12-08']);

      // When
      finishRefresh();

      // Then
      await waitFor(() => {
        expect(result.current.saving).toEqual([]);
      });
    });
  });
});
