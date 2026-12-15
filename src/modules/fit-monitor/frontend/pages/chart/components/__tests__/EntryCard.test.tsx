import { act, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import { ALEX, ALEX_STATS, ROBIN, ROBIN_STATS } from '../../../../../shared/__tests__/fixtures.ts';
import { EntryCard } from '../EntryCard.tsx';
import type { EntryCardProps } from '../EntryCard.tsx';

const renderCard = (props: Partial<EntryCardProps> = {}) =>
  render(
    <EntryCard
      user={ALEX}
      stats={ALEX_STATS}
      daysSinceLastEntry={0}
      period="3M"
      partner={<span>Partner</span>}
      {...props}
    />,
  );

const valueOf = (term: string) => screen.getByText(term).nextElementSibling;

const OUTSIDE_THE_ROWS = { ignore: 'dd' };

describe('EntryCard', () => {
  it('should render what the partner slot gets', () => {
    // When
    renderCard();

    // Then
    expect(screen.getByText('Partner')).toBeInTheDocument();
  });

  it('should show the latest weight and the change with its sign', () => {
    // When
    renderCard();

    // Then
    expect(screen.getByText('112.4 kg', OUTSIDE_THE_ROWS)).toBeInTheDocument();
    expect(screen.getByText('−0.4 kg (−0.4%)')).toBeInTheDocument();
    expect(screen.getByText('in 3M')).toBeInTheDocument();
  });

  it('should colour the change 40% green when the weight drops by 0.4 kg', () => {
    // When
    renderCard();

    // Then
    expect(screen.getByText('−0.4 kg (−0.4%)').style.color).toBe(
      'color-mix(in oklab, var(--color-dex-green-text) 40%, var(--color-dex-ink-muted))',
    );
  });

  it('should name the whole period for All', () => {
    // When
    renderCard({ period: 'All' });

    // Then
    expect(screen.getByText('in total')).toBeInTheDocument();
  });

  it('should show the change per month with its sign in its colour', () => {
    // When
    renderCard();

    // Then
    expect(valueOf('Change per month')).toHaveTextContent(/^−1\.7 kg$/);

    expect(screen.getByText('−1.7 kg').style.color).toBe(
      'color-mix(in oklab, var(--color-dex-green-text) 100%, var(--color-dex-ink-muted))',
    );
  });

  it('should show a muted dash when there is no change per month', () => {
    // When
    renderCard({ user: ROBIN, stats: ROBIN_STATS });

    // Then
    expect(valueOf('Change per month')).toHaveTextContent(/^—$/);
    expect(screen.getByText('—').style.color).toBe('var(--color-dex-ink-muted)');
  });

  it('should show the lowest and the highest with their dates before them', () => {
    // When
    renderCard();

    // Then
    expect(valueOf('Lowest')).toHaveTextContent(/^Dec 8, 2026112\.4 kg$/);
    expect(valueOf('Highest')).toHaveTextContent(/^Dec 1, 2026112\.8 kg$/);
    expect(screen.getByText('Dec 8, 2026')).toHaveClass('text-dex-ink-muted');
    expect(screen.getByText('Dec 1, 2026')).toHaveClass('text-dex-ink-muted');
  });

  it('should mark your own card', () => {
    // When
    renderCard();

    // Then
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(/^AlexYou$/);
  });

  it('should show the last weigh-in in red when it is 7 days old', () => {
    // When
    renderCard({ daysSinceLastEntry: 7 });

    // Then
    expect(screen.getByText('7 days ago')).toHaveClass('text-dex-red-text');
  });

  it('should show it in ink when it is 6 days old', () => {
    // When
    renderCard({ daysSinceLastEntry: 6 });

    // Then
    expect(screen.getByText('6 days ago')).toHaveClass('text-dex-ink');
  });

  it('should show the figures in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderCard({ daysSinceLastEntry: 2 });

    // Then
    expect(screen.getByText('112,4 kg', OUTSIDE_THE_ROWS)).toBeInTheDocument();
    expect(screen.getByText('−0,4 kg (−0,4%)')).toBeInTheDocument();
    expect(screen.getByText('w 3M')).toBeInTheDocument();
    expect(valueOf('Zmiana na miesiąc')).toHaveTextContent(/^−1,7 kg$/);
    expect(valueOf('Najniższa')).toHaveTextContent(/^8 gru 2026112,4 kg$/);
    expect(valueOf('Ostatnie ważenie')).toHaveTextContent(/^przedwczoraj$/);
  });
});
