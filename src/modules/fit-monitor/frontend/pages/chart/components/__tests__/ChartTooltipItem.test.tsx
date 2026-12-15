import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ALEX, NEWEST, OLDEST } from '../../../../../shared/__tests__/fixtures.ts';
import { ChartTooltipItem } from '../ChartTooltipItem.tsx';

const inList = (element: React.ReactElement) => <ul>{element}</ul>;

describe('ChartTooltipItem', () => {
  it('should show the name, the weight, the change and the note', () => {
    // When
    render(inList(<ChartTooltipItem weighIn={{ user: ALEX, entry: NEWEST }} />));

    // Then
    expect(screen.getByText('Alex')).toBeInTheDocument();
    expect(screen.getByText('112.4 kg')).toBeInTheDocument();
    expect(screen.getByText('−0.4 kg')).toBeInTheDocument();
    expect(screen.getByText('After the run')).toBeInTheDocument();
  });

  it('should colour the change 40% green when the weight drops by 0.4 kg', () => {
    // When
    render(inList(<ChartTooltipItem weighIn={{ user: ALEX, entry: NEWEST }} />));

    // Then
    expect(screen.getByText('−0.4 kg').style.color).toBe(
      'color-mix(in oklab, var(--color-dex-green-text) 40%, var(--color-dex-ink-muted))',
    );
  });

  it('should show a dash for the first entry and no note when there is none', () => {
    // When
    render(inList(<ChartTooltipItem weighIn={{ user: ALEX, entry: OLDEST }} />));

    // Then
    expect(screen.getByRole('listitem')).toHaveTextContent(/^Alex112\.8 kg—$/);
  });
});
