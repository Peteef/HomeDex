import { act, fireEvent, render, screen, within } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { PeriodButtons } from '../PeriodButtons.tsx';

const periodGroup = (name: string) => screen.getByRole('group', { name });

describe('PeriodButtons', () => {
  it('should mark the current period as pressed', () => {
    // When
    render(<PeriodButtons period="3M" onChoose={vi.fn()} />);

    // Then
    const buttons = within(periodGroup('Period')).getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual(['1M', '3M', '6M', '1Y', 'All']);

    expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
      'false',
      'false',
    ]);
  });

  it('should choose the period of the clicked button', () => {
    // Given
    const onChoose = vi.fn();
    render(<PeriodButtons period="3M" onChoose={onChoose} />);

    // When
    fireEvent.click(screen.getByRole('button', { name: '1Y' }));

    // Then
    expect(onChoose).toHaveBeenCalledWith('1Y');
  });

  it('should show the Polish labels in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    render(<PeriodButtons period="All" onChoose={vi.fn()} />);

    // Then
    const buttons = within(periodGroup('Okres')).getAllByRole('button');

    expect(buttons.map((button) => button.textContent)).toEqual([
      '1M',
      '3M',
      '6M',
      '1R',
      'Wszystko',
    ]);

    expect(screen.getByRole('button', { name: 'Wszystko' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
