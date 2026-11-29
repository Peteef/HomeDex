import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CalendarDay } from '../../../../features/calendar/index.ts';
import { ALOE, CLOVER, FERN } from '../../__tests__/calendarFixtures.ts';
import { calendarFormat } from '../../internal/calendarFormat.ts';
import { DesktopDayCell } from '../DesktopDayCell.tsx';

const DAY: CalendarDay = {
  date: '2026-11-24',
  inMonth: true,
  isToday: false,
  isPast: false,
  isWeekend: false,
  plants: [FERN, ALOE],
  watered: [],
};

const renderCell = (day: CalendarDay = DAY) => {
  const handlers = { onOpen: vi.fn(), onShowDay: vi.fn() };

  render(
    <table>
      <tbody>
        <tr>
          <DesktopDayCell day={day} format={calendarFormat('en')} {...handlers} />
        </tr>
      </tbody>
    </table>,
  );

  return handlers;
};

describe('DesktopDayCell', () => {
  it('should name its plants, with their urgency for screen readers', () => {
    // When
    renderCell();

    // Then
    expect(
      screen.getByRole('button', { name: "Bulbasaur's fern, 3 days overdue" }),
    ).toBeInTheDocument();

    expect(screen.getByRole('button', { name: "Oddish's aloe, Today" })).toBeInTheDocument();
  });

  it('should say its date without being a button', () => {
    // When
    renderCell();

    // Then
    expect(screen.getByText('Tuesday, November 24, 2 plants to water')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Tuesday/ })).not.toBeInTheDocument();
  });

  it('should list the plants still due today, then the watered ones', () => {
    // When
    renderCell({ ...DAY, isToday: true, plants: [ALOE], watered: [CLOVER] });

    // Then
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      "Oddish's aloe, Today",
      "Hoppip's clover, watered",
    ]);

    expect(
      screen.getByText('Tuesday, November 24, today, 1 plant to water, 1 plant watered'),
    ).toBeInTheDocument();
  });

  it('should take a sixth of the screen height left around the grid, at least 4.75rem', () => {
    // When
    renderCell();

    // Then
    expect(screen.getByRole('cell')).toHaveClass('h-[max(4.75rem,calc((100vh-20.5rem)/6))]');
  });

  it('should not dim the day', () => {
    // When
    renderCell();

    // Then
    expect(screen.getByRole('cell')).not.toHaveClass('bg-dex-shade/10');
  });

  it('should open a plant by its name', () => {
    // Given
    const { onOpen } = renderCell();

    // When
    fireEvent.click(screen.getByRole('button', { name: /^Bulbasaur's fern/ }));

    // Then
    expect(onOpen).toHaveBeenCalledWith(FERN);
  });
});
