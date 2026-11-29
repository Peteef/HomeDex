import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  BUSY_NOVEMBER,
  CLOVER,
  FERN,
  novemberWeeks,
  WATERED_NOVEMBER,
} from '../../__tests__/calendarFixtures.ts';
import { DesktopMonthGrid } from '../DesktopMonthGrid.tsx';

const renderGrid = () => {
  const handlers = { onOpen: vi.fn(), onShowDay: vi.fn() };

  render(<DesktopMonthGrid weeks={novemberWeeks(BUSY_NOVEMBER, WATERED_NOVEMBER)} {...handlers} />);

  return handlers;
};

const cellOf = (dayName: RegExp) => screen.getByText(dayName).closest('td') ?? document.body;

describe('DesktopMonthGrid', () => {
  it('should show the names of the plants in their day, with their urgency for screen readers', () => {
    // When
    renderGrid();

    // Then
    const today = within(cellOf(/^Friday, November 20/));

    expect(
      today.getByRole('button', { name: "Bulbasaur's fern, 3 days overdue" }),
    ).toBeInTheDocument();

    expect(today.getByRole('button', { name: "Oddish's aloe, Today" })).toBeInTheDocument();
  });

  it('should show two names, then how many more, on the smallest screens', () => {
    // When
    renderGrid();

    // Then
    const day = within(cellOf(/^Tuesday, November 24/));
    expect(day.getAllByRole('listitem').filter((item) => item.className === '')).toHaveLength(2);

    expect(day.getByRole('button', { name: '+3 more, on Tuesday, November 24' })).toHaveClass(
      '[@media(height>=58rem)]:hidden',
    );
  });

  it('should show a whole day with more', () => {
    // Given
    const { onShowDay } = renderGrid();

    // When
    fireEvent.click(screen.getByRole('button', { name: /^\+3 more/ }));

    // Then
    expect(onShowDay).toHaveBeenCalledWith('2026-11-24');
  });

  it('should open a plant by its name', () => {
    // Given
    const { onOpen } = renderGrid();

    // When
    fireEvent.click(screen.getByRole('button', { name: /^Bulbasaur's fern/ }));

    // Then
    expect(onOpen).toHaveBeenCalledWith(FERN);
  });

  it('should mark today', () => {
    // When
    renderGrid();

    // Then
    expect(screen.getByText(/^Friday, November 20, today/).parentElement).toHaveClass(
      'ring-dex-red',
    );
  });

  it('should dim the past days and offer nothing to click on those without waterings', () => {
    // When
    renderGrid();

    // Then
    expect(cellOf(/^Monday, November 16/)).toHaveClass('bg-dex-shade/10');
    expect(within(cellOf(/^Monday, November 16/)).queryAllByRole('button')).toHaveLength(0);
    expect(cellOf(/^Friday, November 20/)).not.toHaveClass('bg-dex-shade/10');
  });

  it('should list the plants watered on a past day and open one', () => {
    // Given
    const { onOpen } = renderGrid();
    const day = within(cellOf(/^Wednesday, November 18/));

    // When
    fireEvent.click(day.getByRole('button', { name: "Hoppip's clover, watered" }));

    // Then
    expect(day.getByRole('button', { name: "Sunkern's sunflower, watered" })).toBeInTheDocument();
    expect(onOpen).toHaveBeenCalledWith(CLOVER);
  });
});
