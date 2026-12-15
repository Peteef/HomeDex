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
  it('should list one card per user sorted by username', () => {
    // When
    render(
      <EntryCards users={[ROBIN_ON_CHART, ALEX_ON_CHART]} period="3M" partnerOf={partnerOf} />,
    );

    // Then
    const cards = within(screen.getByRole('list', { name: 'Statistics' })).getAllByRole('listitem');

    expect(cards.map((card) => within(card).getByRole('heading').textContent)).toEqual([
      'AlexYou',
      'Robin',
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

  it('should choose the card by what each user has in the period', () => {
    // Given
    const robinWithoutEntriesInPeriod = { ...ROBIN_ON_CHART, entries: [], trend: [], stats: null };

    // When
    render(
      <EntryCards
        users={[ALEX_ON_CHART, robinWithoutEntriesInPeriod]}
        period="3M"
        partnerOf={partnerOf}
      />,
    );

    // Then
    const [alex, robin] = screen.getAllByRole('listitem').map((card) => card.textContent);
    expect(alex).toContain('112.4 kg');
    expect(alex).toContain('today');
    expect(alex).not.toContain('No weights');
    expect(robin).toContain('No weights in this period');
    expect(robin).toContain('3 days ago');
  });

  it('should give no card to a user without any entry', () => {
    // When
    render(
      <EntryCards users={[SAM_WITHOUT_ENTRIES, ALEX_ON_CHART]} period="3M" partnerOf={partnerOf} />,
    );

    // Then
    expect(
      screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent),
    ).toEqual(['AlexYou']);
  });
});
