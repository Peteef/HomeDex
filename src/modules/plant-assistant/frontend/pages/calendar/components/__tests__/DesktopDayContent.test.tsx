import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CalendarDay } from '../../../../features/calendar/index.ts';
import { ALOE, CLOVER, FERN, IVY, plantOn, SUNFLOWER } from '../../__tests__/calendarFixtures.ts';
import { calendarFormat } from '../../internal/calendarFormat.ts';
import { DesktopDayContent } from '../DesktopDayContent.tsx';

const DAY: CalendarDay = {
  date: '2026-11-24',
  inMonth: true,
  isToday: false,
  isPast: false,
  isWeekend: false,
  plants: [FERN, ALOE],
  watered: [],
};

const renderContent = (day: CalendarDay = DAY) => {
  const handlers = { onOpen: vi.fn(), onShowDay: vi.fn() };
  render(<DesktopDayContent day={day} format={calendarFormat('en')} {...handlers} />);
  return handlers;
};

const names = () => screen.getAllByRole('listitem').map((item) => item.textContent);

describe('DesktopDayContent', () => {
  it('should list the plants to water, then the watered ones', () => {
    // When
    renderContent({ ...DAY, plants: [FERN], watered: [CLOVER] });

    // Then
    expect(names()).toEqual(["Bulbasaur's fern, 3 days overdue", "Hoppip's clover, watered"]);
  });

  it("should show the day's number with how many more on its row", () => {
    // When
    renderContent({ ...DAY, plants: [FERN, ALOE, IVY] });

    // Then
    const more = screen.getByRole('button', { name: '+1 more, on Tuesday, November 24' });
    expect(more.parentElement).toHaveTextContent(/^24/);
  });

  it('should show at most two names, then how many more', () => {
    // When
    renderContent({
      ...DAY,
      plants: [FERN, ALOE, IVY, plantOn(4, 'Four', 'later', 4), plantOn(5, 'Five', 'later', 4)],
    });

    // Then
    expect(screen.getAllByRole('listitem')).toHaveLength(2);

    expect(
      screen.getByRole('button', { name: '+3 more, on Tuesday, November 24' }),
    ).toBeInTheDocument();
  });

  it('should count the watered plants it leaves out in more', () => {
    // When
    renderContent({ ...DAY, plants: [FERN], watered: [CLOVER, SUNFLOWER] });

    // Then
    expect(names()).toEqual(["Bulbasaur's fern, 3 days overdue", "Hoppip's clover, watered"]);

    expect(
      screen.getByRole('button', { name: '+1 more, on Tuesday, November 24' }),
    ).toBeInTheDocument();
  });

  it('should show no more when every name fits', () => {
    // When
    renderContent();

    // Then
    expect(screen.queryByRole('button', { name: /more/ })).not.toBeInTheDocument();
  });

  it('should show the whole day when more is clicked', () => {
    // Given
    const { onShowDay } = renderContent({ ...DAY, watered: [CLOVER] });

    // When
    fireEvent.click(screen.getByRole('button', { name: /^\+1 more/ }));

    // Then
    expect(onShowDay).toHaveBeenCalledWith('2026-11-24');
  });

  it('should open a watered plant by its name', () => {
    // Given
    const { onOpen } = renderContent({ ...DAY, plants: [], watered: [CLOVER] });

    // When
    fireEvent.click(screen.getByRole('button', { name: /^Hoppip's clover/ }));

    // Then
    expect(onOpen).toHaveBeenCalledWith(CLOVER);
  });
});
