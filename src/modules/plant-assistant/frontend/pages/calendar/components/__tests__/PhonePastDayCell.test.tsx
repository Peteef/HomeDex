import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CalendarDay } from '../../../../features/calendar/index.ts';
import { CLOVER, SUNFLOWER } from '../../__tests__/calendarFixtures.ts';
import { calendarFormat } from '../../internal/calendarFormat.ts';
import { PhonePastDayCell } from '../PhonePastDayCell.tsx';

const DAY: CalendarDay = {
  date: '2026-11-19',
  inMonth: true,
  isToday: false,
  isPast: true,
  isWeekend: false,
  plants: [],
  watered: [],
};

const renderCell = (day: CalendarDay, selected = false) => {
  const onSelect = vi.fn();

  render(
    <table>
      <tbody>
        <tr>
          <PhonePastDayCell
            day={day}
            selected={selected}
            format={calendarFormat('en')}
            onSelect={onSelect}
          />
        </tr>
      </tbody>
    </table>,
  );

  return onSelect;
};

describe('PhonePastDayCell', () => {
  it('should show a dimmed day, named for screen readers, without a button', () => {
    // When
    renderCell(DAY);

    // Then
    expect(screen.getByText('Thursday, November 19')).toBeInTheDocument();
    expect(screen.getByText('Thursday, November 19').parentElement).toHaveClass('bg-dex-shade/10');
    expect(screen.getByText('Thursday, November 19').parentElement).not.toHaveClass('rounded-xl');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('should count the watered plants in the neutral style', () => {
    // When
    renderCell({ ...DAY, watered: [CLOVER, SUNFLOWER] });

    // Then
    const day = screen.getByRole('button', { name: 'Thursday, November 19, 2 plants watered' });
    expect(day).toHaveClass('bg-dex-shade/10');
    expect(day).not.toHaveClass('rounded-xl');
    expect(within(day).getByText('2')).toHaveClass('bg-dex-surface', 'text-dex-ink');
  });

  it('should select a day with waterings', () => {
    // Given
    const onSelect = renderCell({ ...DAY, watered: [CLOVER] });

    // When
    fireEvent.click(screen.getByRole('button', { name: /^Thursday, November 19/ }));

    // Then
    expect(onSelect).toHaveBeenCalledWith('2026-11-19');
  });

  it('should mark the selected day', () => {
    // When
    renderCell({ ...DAY, watered: [CLOVER] }, true);

    // Then
    const day = screen.getByRole('button', { name: /^Thursday, November 19/ });
    expect(day).toHaveAttribute('aria-pressed', 'true');
    expect(day).toHaveClass('bg-dex-surface');
  });

  it('should show a weekend day in red', () => {
    // When
    renderCell({ ...DAY, date: '2026-11-15', isWeekend: true, watered: [CLOVER] });

    // Then
    expect(screen.getByRole('button', { name: /^Sunday, November 15/ })).toHaveClass(
      'text-dex-red-text',
    );
  });
});
