import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  ALEX_ON_CHART,
  ROBIN_ON_CHART,
  SAM_WITHOUT_ENTRIES,
} from '../../../../../shared/__tests__/fixtures.ts';
import { ChartLegend } from '../ChartLegend.tsx';

describe('ChartLegend', () => {
  it('should name every shown user next to a mark in their colour', () => {
    // When
    render(
      <ChartLegend
        users={[ALEX_ON_CHART, ROBIN_ON_CHART, SAM_WITHOUT_ENTRIES]}
        partnerArtOf={() => null}
      />,
    );

    // Then
    const items = within(screen.getByRole('list', { name: 'Legend' })).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['Alex', 'Robin', 'Sam']);

    expect(items[2]?.firstElementChild).toHaveAttribute(
      'style',
      'background-color: var(--color-dex-series-3);',
    );
  });
});
