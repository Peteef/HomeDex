import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { CalendarDay } from '../../../../features/calendar/index.ts';
import { ALOE, CLOVER, FERN, IVY } from '../../__tests__/calendarFixtures.ts';
import { calendarFormat } from '../../internal/calendarFormat.ts';
import { PhoneDayCell } from '../PhoneDayCell.tsx';

const DAY: CalendarDay = {
  date: '2026-11-24',
  inMonth: true,
  isToday: false,
  isPast: false,
  isWeekend: false,
  plants: [],
  watered: [],
};

const inRow = (cell: ReactNode) => (
  <table>
    <tbody>
      <tr>{cell}</tr>
    </tbody>
  </table>
);

const renderCell = (day: CalendarDay, selected = false) => {
  const onSelect = vi.fn();

  render(
    inRow(
      <PhoneDayCell
        day={day}
        selected={selected}
        format={calendarFormat('en')}
        onSelect={onSelect}
      />,
    ),
  );

  return onSelect;
};

describe('PhoneDayCell', () => {
  it('should mark today and the selected day', () => {
    // When
    renderCell({ ...DAY, isToday: true }, true);

    // Then
    const day = screen.getByRole('button', { name: /^Tuesday, November 24, today/ });
    expect(day).toHaveClass('ring-dex-red', 'rounded-xl');
    expect(day).toHaveAttribute('aria-pressed', 'true');
  });

  it('should count the plants in red when one is overdue', () => {
    // When
    renderCell({ ...DAY, plants: [FERN, ALOE] });

    // Then
    const day = screen.getByRole('button', { name: /2 plants to water/ });
    expect(within(day).getByText('2')).toHaveClass('bg-dex-red-soft');
  });

  it('should count the plants to water and the watered ones in the neutral style', () => {
    // When
    renderCell({ ...DAY, isToday: true, plants: [ALOE], watered: [CLOVER] });

    // Then
    const day = screen.getByRole('button', { name: /1 plant to water, 1 plant watered$/ });
    expect(within(day).getByText('2')).toHaveClass('bg-dex-surface', 'text-dex-ink');
  });

  it('should show a weekend day of the month in red', () => {
    // When
    renderCell({ ...DAY, date: '2026-11-28', isWeekend: true });

    // Then
    expect(screen.getByRole('button', { name: 'Saturday, November 28' })).toHaveClass(
      'text-dex-red-text',
    );
  });

  it('should show no count on a day without plants', () => {
    // When
    renderCell(DAY);

    // Then
    expect(screen.getByRole('button', { name: 'Tuesday, November 24' })).toHaveTextContent(
      /^24Tuesday/,
    );
  });

  it('should dim a day outside the month', () => {
    // When
    renderCell({ ...DAY, inMonth: false, plants: [IVY] });

    // Then
    expect(screen.getByRole('button', { name: /^Tuesday, November 24/ })).toHaveClass(
      'text-dex-ink-muted',
    );
  });

  it('should select the day', () => {
    // Given
    const onSelect = renderCell(DAY);

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Tuesday, November 24' }));

    // Then
    expect(onSelect).toHaveBeenCalledWith('2026-11-24');
  });
});
