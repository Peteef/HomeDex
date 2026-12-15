import { act, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import { ROBIN_ON_CHART, SAM_WITHOUT_ENTRIES } from '../../../../../shared/__tests__/fixtures.ts';
import { EmptyEntryCard } from '../EmptyEntryCard.tsx';

const ROBIN_WITHOUT_ENTRIES_IN_PERIOD = {
  ...ROBIN_ON_CHART,
  entries: [],
  trend: [],
  stats: null,
  daysSinceLastEntry: 120,
};

describe('EmptyEntryCard', () => {
  it('should say there are no weights in this period and show the last weigh-in', () => {
    // When
    render(
      <EmptyEntryCard
        dexNo={3}
        user={ROBIN_WITHOUT_ENTRIES_IN_PERIOD}
        partner={<span>Partner</span>}
      />,
    );

    // Then
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Robin');
    expect(screen.getByText('No. 003')).toBeInTheDocument();
    expect(screen.getByText('Partner')).toBeInTheDocument();
    expect(screen.getByText('No weights in this period')).toBeInTheDocument();
    expect(screen.getByRole('definition')).toHaveTextContent('120 days ago');
  });

  it('should say there are no weights yet when the user has none', () => {
    // When
    render(<EmptyEntryCard dexNo={1} user={SAM_WITHOUT_ENTRIES} partner={null} />);

    // Then
    expect(screen.getByText('No weights yet')).toBeInTheDocument();
    expect(screen.queryByRole('term')).not.toBeInTheDocument();
  });

  it('should say both in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    render(
      <>
        <EmptyEntryCard dexNo={1} user={ROBIN_WITHOUT_ENTRIES_IN_PERIOD} partner={null} />
        <EmptyEntryCard dexNo={2} user={SAM_WITHOUT_ENTRIES} partner={null} />
      </>,
    );

    // Then
    expect(screen.getByText('Brak wpisów w tym okresie')).toBeInTheDocument();
    expect(screen.getByText('Nie ma jeszcze żadnej wagi')).toBeInTheDocument();
  });
});
