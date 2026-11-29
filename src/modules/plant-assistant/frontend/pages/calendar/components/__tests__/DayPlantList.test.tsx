import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CalendarDay } from '../../../../features/calendar/index.ts';
import { ALOE, CLOVER, FERN, SUNFLOWER } from '../../__tests__/calendarFixtures.ts';
import { DayPlantList } from '../DayPlantList.tsx';

const dayWith = (
  plants: CalendarDay['plants'],
  watered: CalendarDay['watered'] = [],
): CalendarDay => ({
  date: '2026-11-20',
  inMonth: true,
  isToday: true,
  isPast: false,
  isWeekend: false,
  plants,
  watered,
});

describe('DayPlantList', () => {
  it('should list the plants of the day in their order', () => {
    // When
    render(<DayPlantList day={dayWith([FERN, ALOE])} onOpen={vi.fn()} />);

    // Then
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      "Bulbasaur's fern3 days overdue",
      "Oddish's aloeToday",
    ]);
  });

  it('should open a plant', () => {
    // Given
    const onOpen = vi.fn();
    render(<DayPlantList day={dayWith([FERN])} onOpen={onOpen} />);

    // When
    fireEvent.click(screen.getByRole('button', { name: /^Bulbasaur's fern/ }));

    // Then
    expect(onOpen).toHaveBeenCalledWith(FERN);
  });

  it('should list the watered plants in their own group, after the plants to water', () => {
    // When
    render(<DayPlantList day={dayWith([ALOE], [CLOVER, SUNFLOWER])} onOpen={vi.fn()} />);

    // Then
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      "Oddish's aloeToday",
      "Hoppip's clover",
      "Sunkern's sunflower",
    ]);

    const watered = screen.getByRole('list', { name: 'Watered' });
    expect(watered.querySelectorAll('svg.lucide-check')).toHaveLength(2);
  });

  it('should open a watered plant', () => {
    // Given
    const onOpen = vi.fn();
    render(<DayPlantList day={dayWith([], [CLOVER])} onOpen={onOpen} />);

    // When
    fireEvent.click(screen.getByRole('button', { name: "Hoppip's clover" }));

    // Then
    expect(onOpen).toHaveBeenCalledWith(CLOVER);
  });

  it('should say when nothing needs water that day', () => {
    // When
    render(<DayPlantList day={dayWith([])} onOpen={vi.fn()} />);

    // Then
    expect(screen.getByText('Nothing to water on this day.')).toBeInTheDocument();
  });
});
