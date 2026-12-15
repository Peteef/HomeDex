import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  ALEX_ON_CHART,
  ROBIN_ON_CHART,
  SAM_WITHOUT_ENTRIES,
} from '../../../../../shared/__tests__/fixtures.ts';
import type { ChartUser } from '../../../../../shared/api.ts';
import { EntryCards } from '../EntryCards.tsx';

const partnerOf = ({ username }: ChartUser) => <span>Partner of {username}</span>;

describe('EntryCards', () => {
  it('should list one card per user in Dex order', () => {
    // When
    render(
      <EntryCards
        users={[SAM_WITHOUT_ENTRIES, ROBIN_ON_CHART, ALEX_ON_CHART]}
        period="3M"
        partnerOf={partnerOf}
      />,
    );

    // Then
    const cards = within(screen.getByRole('list', { name: 'Statistics' })).getAllByRole('listitem');

    expect(cards.map((card) => within(card).getByRole('heading').textContent)).toEqual([
      'AlexYou',
      'Robin',
      'Sam',
    ]);

    expect(cards.map((card) => within(card).getByText(/^No\./).textContent)).toEqual([
      'No. 001',
      'No. 002',
      'No. 003',
    ]);
  });

  it('should give each card the partner for its user', () => {
    // Given
    const partnerSpy = vi.fn(partnerOf);

    // When
    render(<EntryCards users={[ROBIN_ON_CHART]} period="3M" partnerOf={partnerSpy} />);

    // Then
    expect(partnerSpy).toHaveBeenCalledWith(ROBIN_ON_CHART);
    expect(screen.getByText('Partner of Robin')).toBeInTheDocument();
  });

  it('should choose the card by what each user has', () => {
    // Given
    const robinWithoutEntriesInPeriod = { ...ROBIN_ON_CHART, entries: [], trend: [], stats: null };

    // When
    render(
      <EntryCards
        users={[ALEX_ON_CHART, robinWithoutEntriesInPeriod, SAM_WITHOUT_ENTRIES]}
        period="3M"
        partnerOf={partnerOf}
      />,
    );

    // Then
    const [alex, robin, sam] = screen.getAllByRole('listitem').map((card) => card.textContent);
    expect(alex).toContain('112.4 kg');
    expect(alex).toContain('today');
    expect(alex).not.toContain('No weights');
    expect(robin).toContain('No weights in this period');
    expect(robin).toContain('3 days ago');
    expect(sam).toContain('No weights yet');
    expect(sam).not.toContain('Last weigh-in');
  });
});
