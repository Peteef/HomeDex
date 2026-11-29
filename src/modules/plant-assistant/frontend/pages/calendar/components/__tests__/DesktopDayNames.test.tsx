import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CalendarDay } from '../../../../features/calendar/index.ts';
import { ALOE, CLOVER, FERN, IVY, plantOn, SUNFLOWER } from '../../__tests__/calendarFixtures.ts';
import { calendarFormat } from '../../internal/calendarFormat.ts';
import { DesktopDayNames } from '../DesktopDayNames.tsx';

const DAY: CalendarDay = {
  date: '2026-11-24',
  inMonth: true,
  isToday: false,
  isPast: false,
  isWeekend: false,
  plants: [FERN, ALOE],
  watered: [],
};

const renderNames = (day: CalendarDay = DAY) => {
  const handlers = { onOpen: vi.fn(), onShowDay: vi.fn() };
  render(<DesktopDayNames day={day} format={calendarFormat('en')} {...handlers} />);
  return handlers;
};

const names = () => screen.getAllByRole('listitem').map((item) => item.textContent);

describe('DesktopDayNames', () => {
  it('should list the plants to water, then the watered ones', () => {
    // When
    renderNames({ ...DAY, plants: [FERN], watered: [CLOVER] });

    // Then
    expect(names()).toEqual(["Bulbasaur's fern, 3 days overdue", "Hoppip's clover, watered"]);
  });

  it('should show at most three names, then how many more', () => {
    // When
    renderNames({
      ...DAY,
      plants: [FERN, ALOE, IVY, plantOn(4, 'Four', 'later', 4), plantOn(5, 'Five', 'later', 4)],
    });

    // Then
    expect(screen.getAllByRole('listitem')).toHaveLength(3);

    expect(
      screen.getByRole('button', { name: '+2 more, on Tuesday, November 24' }),
    ).toBeInTheDocument();
  });

  it('should count the watered plants it leaves out in more', () => {
    // When
    renderNames({ ...DAY, plants: [FERN, ALOE], watered: [CLOVER, SUNFLOWER] });

    // Then
    expect(names()).toEqual([
      "Bulbasaur's fern, 3 days overdue",
      "Oddish's aloe, Today",
      "Hoppip's clover, watered",
    ]);

    expect(
      screen.getByRole('button', { name: '+1 more, on Tuesday, November 24' }),
    ).toBeInTheDocument();
  });

  it('should show no more when every name fits', () => {
    // When
    renderNames();

    // Then
    expect(screen.queryByRole('button', { name: /more/ })).not.toBeInTheDocument();
  });

  it('should show the whole day when more is clicked', () => {
    // Given
    const { onShowDay } = renderNames({ ...DAY, watered: [CLOVER, SUNFLOWER] });

    // When
    fireEvent.click(screen.getByRole('button', { name: /^\+1 more/ }));

    // Then
    expect(onShowDay).toHaveBeenCalledWith('2026-11-24');
  });

  it('should open a watered plant by its name', () => {
    // Given
    const { onOpen } = renderNames({ ...DAY, plants: [], watered: [CLOVER] });

    // When
    fireEvent.click(screen.getByRole('button', { name: /^Hoppip's clover/ }));

    // Then
    expect(onOpen).toHaveBeenCalledWith(CLOVER);
  });
});
