import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CalendarDay } from '../../../../features/calendar/index.ts';
import { CLOVER, SUNFLOWER } from '../../__tests__/calendarFixtures.ts';
import { calendarFormat } from '../../internal/calendarFormat.ts';
import { DesktopPastDayCell } from '../DesktopPastDayCell.tsx';

const DAY: CalendarDay = {
  date: '2026-11-19',
  inMonth: true,
  isToday: false,
  isPast: true,
  isWeekend: false,
  plants: [],
  watered: [],
};

const renderCell = (day: CalendarDay = DAY) => {
  const handlers = { onOpen: vi.fn(), onShowDay: vi.fn() };

  render(
    <table>
      <tbody>
        <tr>
          <DesktopPastDayCell day={day} format={calendarFormat('en')} {...handlers} />
        </tr>
      </tbody>
    </table>,
  );

  return handlers;
};

describe('DesktopPastDayCell', () => {
  it('should dim the day and show its number in ink', () => {
    // When
    renderCell();

    // Then
    expect(screen.getByRole('cell')).toHaveClass(
      'bg-dex-shade/10',
      'h-[max(4.75rem,calc((100vh-20.5rem)/6))]',
    );

    expect(screen.getByText('19').parentElement).toHaveClass('text-dex-ink');
  });

  it('should show the day, named for screen readers, without a button', () => {
    // When
    renderCell();

    // Then
    expect(screen.getByText('Thursday, November 19')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('should list the plants watered that day', () => {
    // When
    renderCell({ ...DAY, watered: [CLOVER, SUNFLOWER] });

    // Then
    expect(screen.getAllByRole('button').map((name) => name.textContent)).toEqual([
      "Hoppip's clover, watered",
      "Sunkern's sunflower, watered",
    ]);

    expect(screen.getByText('Thursday, November 19, 2 plants watered')).toBeInTheDocument();
  });

  it('should open a watered plant', () => {
    // Given
    const { onOpen } = renderCell({ ...DAY, watered: [CLOVER] });

    // When
    fireEvent.click(screen.getByRole('button', { name: /^Hoppip's clover/ }));

    // Then
    expect(onOpen).toHaveBeenCalledWith(CLOVER);
  });

  it('should show a weekend day in red', () => {
    // When
    renderCell({ ...DAY, date: '2026-11-15', isWeekend: true });

    // Then
    expect(screen.getByText('15').parentElement).toHaveClass('text-dex-red-text');
  });
});
