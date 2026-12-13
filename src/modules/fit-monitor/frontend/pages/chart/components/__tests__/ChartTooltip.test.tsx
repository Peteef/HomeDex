import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ALEX, NEWEST, ROBIN, ROBIN_ENTRY } from '../../../../../shared/__tests__/fixtures.ts';
import { ChartTooltip } from '../ChartTooltip.tsx';

describe('ChartTooltip', () => {
  it('should show the date and list every user with an entry that day', () => {
    // When
    render(
      <ChartTooltip
        date="2026-12-08"
        weighIns={[
          { user: ALEX, entry: NEWEST },
          { user: ROBIN, entry: { ...ROBIN_ENTRY, date: '2026-12-08' } },
        ]}
      />,
    );

    // Then
    expect(screen.getByText('Tue, Dec 8, 2026')).toBeInTheDocument();

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Alex112.4 kg−0.4 kgAfter the run',
      'Robin64.2 kg—Morning',
    ]);
  });
});
