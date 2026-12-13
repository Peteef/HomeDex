import { fakeApi, ok } from '#platform/frontend/testing';
import { describe, expect, it } from 'vitest';
import { CHART, ROUTES } from '../../../../../shared/__tests__/fixtures.ts';
import { fetchChart } from '../chartApi.ts';

describe('chart API', () => {
  it('should fetch the chart of the given period', async () => {
    // Given
    const api = fakeApi({ [ROUTES.chart1Y]: ok(CHART) });

    // When
    const answer = await fetchChart('1Y');

    // Then
    expect(answer).toEqual(CHART);
    expect(api.callsTo(ROUTES.chart1Y)).toHaveLength(1);
  });
});
