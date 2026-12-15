import { act, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import { LastWeighIn } from '../LastWeighIn.tsx';

const renderRow = (daysSinceLastEntry: number) =>
  render(
    <dl>
      <LastWeighIn daysSinceLastEntry={daysSinceLastEntry} />
    </dl>,
  );

describe('LastWeighIn', () => {
  it.each([
    [0, 'today'],
    [1, 'yesterday'],
    [9, '9 days ago'],
  ])('should say how long ago when it is %i days old', (days, expected) => {
    // When
    renderRow(days);

    // Then
    expect(screen.getByRole('term')).toHaveTextContent('Last weigh-in');
    expect(screen.getByRole('definition').textContent).toBe(expected);
  });

  it('should say it in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderRow(1);

    // Then
    expect(screen.getByRole('term')).toHaveTextContent('Ostatnie ważenie');
    expect(screen.getByRole('definition')).toHaveTextContent('wczoraj');
  });

  it('should show the last weigh-in in red with an alert icon when it is 7 days old', () => {
    // When
    renderRow(7);

    // Then
    const value = screen.getByText('7 days ago');
    expect(value).toHaveClass('text-dex-red-text');
    expect(value.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('should show it in ink without an icon when it is 6 days old', () => {
    // When
    renderRow(6);

    // Then
    const value = screen.getByText('6 days ago');
    expect(value).toHaveClass('text-dex-ink');
    expect(value).not.toHaveClass('text-dex-red-text');
    expect(value.querySelector('svg')).toBeNull();
  });
});
