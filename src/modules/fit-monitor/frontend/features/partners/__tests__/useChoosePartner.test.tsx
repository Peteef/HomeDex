import { fakeApi, ok, status, withProviders } from '#platform/frontend/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { CHART, ROUTES, STATUS } from '../../../../shared/__tests__/fixtures.ts';
import { useChart } from '../../chart/index.ts';
import { useStatus } from '../../status/index.ts';
import { useChoosePartner } from '../useChoosePartner.ts';

const wrapper = ({ children }: { children: ReactNode }) => withProviders(children);

describe('useChoosePartner', () => {
  it('should save the slot and then refresh every query of the module', async () => {
    // Given
    const api = fakeApi({
      [ROUTES.chart3M]: ok(CHART),
      [ROUTES.status]: ok(STATUS),
      [ROUTES.putPartner]: { status: 204 },
    });

    const { result } = renderHook(
      () => ({
        chart: useChart('3M'),
        status: useStatus(),
        choosePartner: useChoosePartner(),
      }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.chart.data).toBeDefined();
    });

    await waitFor(() => {
      expect(result.current.status.data).toBeDefined();
    });

    // When
    await act(() => result.current.choosePartner.mutateAsync(5));

    // Then
    expect(api.callsTo(ROUTES.putPartner)[0]?.body).toEqual({ slot: 5 });
    expect(api.callsTo(ROUTES.chart3M)).toHaveLength(2);
    expect(api.callsTo(ROUTES.status)).toHaveLength(2);
  });

  it('should reject and refresh nothing when the save fails', async () => {
    // Given
    const api = fakeApi({
      [ROUTES.chart3M]: ok(CHART),
      [ROUTES.status]: ok(STATUS),
      [ROUTES.putPartner]: status(500),
    });

    const { result } = renderHook(
      () => ({
        chart: useChart('3M'),
        status: useStatus(),
        choosePartner: useChoosePartner(),
      }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.chart.data).toBeDefined();
    });

    await waitFor(() => {
      expect(result.current.status.data).toBeDefined();
    });

    // When
    const saving = act(() => result.current.choosePartner.mutateAsync(5));

    // Then
    await expect(saving).rejects.toThrow('500');
    expect(api.callsTo(ROUTES.chart3M)).toHaveLength(1);
    expect(api.callsTo(ROUTES.status)).toHaveLength(1);
  });
});
