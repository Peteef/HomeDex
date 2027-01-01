import { act, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import { NEWEST, OLDEST } from '../../../../../shared/__tests__/fixtures.ts';
import { MobileEntrySummary } from '../MobileEntrySummary.tsx';

const parts = (container: HTMLElement) =>
  [...(container.firstElementChild?.children ?? [])].map((part) => part.textContent);

describe('MobileEntrySummary', () => {
  it('should show the date and the weight, then the note and the change', () => {
    // When
    const { container } = render(<MobileEntrySummary entry={NEWEST} />);

    // Then
    expect(parts(container)).toEqual(['Tue, Dec 8, 2026', '112.4 kg', 'After the run', '−0.4 kg']);
  });

  it('should colour the change 40% green when the weight drops by 0.4 kg', () => {
    // When
    render(<MobileEntrySummary entry={NEWEST} />);

    // Then
    expect(screen.getByText('−0.4 kg').style.color).toBe(
      'color-mix(in oklab, var(--color-dex-green-text) 40%, var(--color-dex-ink-muted))',
    );
  });

  it('should show a dash for the first entry and no note', () => {
    // When
    const { container } = render(<MobileEntrySummary entry={OLDEST} />);

    // Then
    expect(parts(container)).toEqual(['Tue, Dec 1, 2026', '112.8 kg', '', '—']);
  });

  it('should show the date and the numbers in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    const { container } = render(<MobileEntrySummary entry={NEWEST} />);

    // Then
    expect(parts(container)).toEqual(['wt., 8 gru 2026', '112,4 kg', 'After the run', '−0,4 kg']);
  });
});
