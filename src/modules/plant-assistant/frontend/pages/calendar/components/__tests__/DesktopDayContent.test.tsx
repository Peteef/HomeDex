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

  it('should show two names on any screen and up to five on taller screens', () => {
    // When
    renderContent({
      ...DAY,
      plants: [FERN, ALOE, IVY, plantOn(4, 'Four', 'later', 4), plantOn(5, 'Five', 'later', 4)],
      watered: [CLOVER],
    });

    // Then
    expect(screen.getAllByRole('listitem').map((item) => item.className)).toEqual([
      '',
      '',
      'hidden [@media(height>=58rem)]:block',
      'hidden [@media(height>=67rem)]:block',
      'hidden [@media(height>=76rem)]:block',
    ]);
  });

  it('should count what each band of screen heights leaves out in its own more', () => {
    // When
    renderContent({
      ...DAY,
      plants: [FERN, ALOE, IVY, plantOn(4, 'Four', 'later', 4), plantOn(5, 'Five', 'later', 4)],
      watered: [CLOVER],
    });

    // Then
    const more = screen.getAllByRole('button', { name: /more/ });

    expect(more.map((button) => button.textContent)).toEqual([
      '+4 more, on Tuesday, November 24',
      '+3 more, on Tuesday, November 24',
      '+2 more, on Tuesday, November 24',
      '+1 more, on Tuesday, November 24',
    ]);

    expect(more[0]).toHaveClass('inline-flex', '[@media(height>=58rem)]:hidden');
    expect(more[1]).toHaveClass('hidden', '[@media(58rem<=height<67rem)]:inline-flex');
    expect(more[2]).toHaveClass('hidden', '[@media(67rem<=height<76rem)]:inline-flex');
    expect(more[3]).toHaveClass('hidden', '[@media(height>=76rem)]:inline-flex');
  });

  it('should leave out the more of a band that shows every name', () => {
    // When
    renderContent({ ...DAY, plants: [FERN, ALOE, IVY] });

    // Then
    expect(
      screen.getAllByRole('button', { name: /more/ }).map((button) => button.textContent),
    ).toEqual(['+1 more, on Tuesday, November 24']);
  });

  it('should count the watered plants it leaves out in more', () => {
    // When
    renderContent({ ...DAY, plants: [FERN], watered: [CLOVER, SUNFLOWER] });

    // Then
    expect(names()).toEqual([
      "Bulbasaur's fern, 3 days overdue",
      "Hoppip's clover, watered",
      "Sunkern's sunflower, watered",
    ]);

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
