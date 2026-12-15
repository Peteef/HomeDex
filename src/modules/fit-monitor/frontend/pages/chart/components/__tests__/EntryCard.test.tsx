import { act, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import {
  ALEX_ON_CHART,
  ALEX_STATS,
  ROBIN_ON_CHART,
  ROBIN_STATS,
} from '../../../../../shared/__tests__/fixtures.ts';
import type { ChartUser, Stats } from '../../../../../shared/api.ts';
import type { Period } from '../../../../../shared/periods.ts';
import { EntryCard } from '../EntryCard.tsx';

const renderCard = (
  user: ChartUser = ALEX_ON_CHART,
  stats: Stats = ALEX_STATS,
  period: Period = '3M',
) =>
  render(
    <EntryCard
      dexNo={1}
      user={user}
      stats={stats}
      period={period}
      partner={<span>Partner</span>}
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
    renderCard(ALEX_ON_CHART, ALEX_STATS, 'All');

    // Then
    expect(screen.getByText('in total')).toBeInTheDocument();
  });

  it('should show the average per month, the lowest and the highest with their dates', () => {
    // When
    renderCard();

    // Then
    expect(valueOf('Average per month')).toHaveTextContent(/^−1\.7 kg$/);
    expect(valueOf('Lowest')).toHaveTextContent(/^112\.4 kg · Dec 8, 2026$/);
    expect(valueOf('Highest')).toHaveTextContent(/^112\.8 kg · Dec 1, 2026$/);
  });

  it('should show a dash when there is no monthly average', () => {
    // When
    renderCard(ROBIN_ON_CHART, ROBIN_STATS);

    // Then
    expect(valueOf('Average per month')).toHaveTextContent(/^—$/);
  });

  it('should mark your own card', () => {
    // When
    renderCard();

    // Then
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(/^AlexYou$/);
  });

  it('should show the last weigh-in in red when it is 7 days old', () => {
    // When
    renderCard({ ...ALEX_ON_CHART, daysSinceLastEntry: 7 });

    // Then
    expect(screen.getByText('7 days ago')).toHaveClass('text-dex-red-text');
  });

  it('should show it in ink when it is 6 days old', () => {
    // When
    renderCard({ ...ALEX_ON_CHART, daysSinceLastEntry: 6 });

    // Then
    expect(screen.getByText('6 days ago')).toHaveClass('text-dex-ink');
  });

  it('should show the figures in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderCard({ ...ALEX_ON_CHART, daysSinceLastEntry: 2 });

    // Then
    expect(screen.getByText('112,4 kg', OUTSIDE_THE_ROWS)).toBeInTheDocument();
    expect(screen.getByText('−0,4 kg (−0,4%)')).toBeInTheDocument();
    expect(screen.getByText('w 3M')).toBeInTheDocument();
    expect(valueOf('Średnio na miesiąc')).toHaveTextContent(/^−1,7 kg$/);
    expect(valueOf('Najniższa')).toHaveTextContent(/^112,4 kg · 8 gru 2026$/);
    expect(valueOf('Ostatnie ważenie')).toHaveTextContent(/^przedwczoraj$/);
  });
});
