import { fakeApi, ok, withProviders } from '#platform/frontend/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import {
  ALEX,
  NEWEST,
  ROBIN,
  ROUTES,
  STATUS,
  TODAY,
} from '../../../../shared/__tests__/fixtures.ts';
import { useEntries, useUsers, YOU } from '../../entries/index.ts';
import { useStatus } from '../../status/index.ts';
import { useImportEntries } from '../useImportEntries.ts';

const wrapper = ({ children }: { children: ReactNode }) => withProviders(children);

const ROWS = [{ date: '2026-12-01', weightKg: 112.8, note: null }];

describe('useImportEntries', () => {
  it('should import the rows and then refresh every query of the module', async () => {
    // Given
    const api = fakeApi({
      [ROUTES.ownEntries]: ok({ today: TODAY, user: ALEX, entries: [NEWEST] }),
      [ROUTES.users]: ok({ users: [ALEX, ROBIN] }),
      [ROUTES.status]: ok(STATUS),
      [ROUTES.importEntries]: ok({ added: 1, replaced: 0, unchanged: 0 }),
    });

    const { result } = renderHook(
      () => ({
        entries: useEntries(YOU),
        users: useUsers(),
        status: useStatus(),
        importEntries: useImportEntries(),
      }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.entries.data).toBeDefined();
    });

    await waitFor(() => {
      expect(result.current.users.data).toBeDefined();
    });

    await waitFor(() => {
      expect(result.current.status.data).toBeDefined();
    });

    // When
    const answer = await act(() => result.current.importEntries.mutateAsync(ROWS));

    // Then
    expect(answer).toEqual({ added: 1, replaced: 0, unchanged: 0 });
    expect(api.callsTo(ROUTES.importEntries)[0]?.body).toEqual({ rows: ROWS });
    expect(api.callsTo(ROUTES.ownEntries)).toHaveLength(2);
    expect(api.callsTo(ROUTES.users)).toHaveLength(2);
    expect(api.callsTo(ROUTES.status)).toHaveLength(2);
  });
});
