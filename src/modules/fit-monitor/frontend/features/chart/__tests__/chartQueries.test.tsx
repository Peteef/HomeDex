import { fakeApi, ok, withProviders } from '#platform/frontend/testing';
import type { FakeResponse } from '#platform/frontend/testing';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { CHART, ROUTES } from '../../../../shared/__tests__/fixtures.ts';
import type { ChartAnswer } from '../../../../shared/api.ts';
import type { Period } from '../../../../shared/periods.ts';
import { useChart } from '../index.ts';

const wrapper = ({ children }: { children: ReactNode }) => withProviders(children);

const CHART_1Y: ChartAnswer = {
  ...CHART,
  period: { key: '1Y', from: '2025-12-08', to: '2026-12-08' },
};

describe('useChart', () => {
  it('should load the chosen period', async () => {
    // Given
    fakeApi({ [ROUTES.chart1Y]: ok(CHART_1Y) });

    // When
    const { result } = renderHook(() => useChart('1Y'), { wrapper });

    // Then
    await waitFor(() => {
      expect(result.current.data).toEqual(CHART_1Y);
    });
  });

  it('should keep the previous answer while the next period loads', async () => {
    // Given
    fakeApi({
      [ROUTES.chart3M]: ok(CHART),
      [ROUTES.chart1Y]: () => new Promise<FakeResponse>(() => undefined),
    });

    const { result, rerender } = renderHook((period: Period) => useChart(period), {
      wrapper,
      initialProps: '3M',
    });

    await waitFor(() => {
      expect(result.current.data).toEqual(CHART);
    });

    // When
    rerender('1Y');

    // Then
    expect(result.current.data).toEqual(CHART);
    expect(result.current.isPlaceholderData).toBe(true);
  });
});
