import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CalendarDay } from '../../../../features/calendar/index.ts';
import { FERN } from '../../__tests__/calendarFixtures.ts';
import { calendarFormat } from '../../internal/calendarFormat.ts';
import { DesktopDayNumber } from '../DesktopDayNumber.tsx';

const DAY: CalendarDay = {
  date: '2026-11-24',
  inMonth: true,
  isToday: false,
  isPast: false,
  isWeekend: false,
  plants: [FERN],
  watered: [],
};

const renderNumber = (day: CalendarDay) => {
  render(<DesktopDayNumber day={day} format={calendarFormat('en')} />);
};

describe('DesktopDayNumber', () => {
  it('should show the number in ink and say the day for screen readers', () => {
    // When
    renderNumber(DAY);

    // Then
    expect(screen.getByText('24').parentElement).toHaveClass('text-dex-ink');
    expect(screen.getByText('Tuesday, November 24, 1 plant to water')).toBeInTheDocument();
  });

  it('should mark today', () => {
    // When
    renderNumber({ ...DAY, isToday: true });

    // Then
    expect(screen.getByText('24').parentElement).toHaveClass('ring-dex-red');
  });

  it('should show a weekend day of the month in red', () => {
    // When
    renderNumber({ ...DAY, date: '2026-11-28', isWeekend: true });

    // Then
    expect(screen.getByText('28').parentElement).toHaveClass('text-dex-red-text');
  });

  it('should keep a weekday of another month muted', () => {
    // When
    renderNumber({ ...DAY, date: '2026-12-03', inMonth: false });

    // Then
    expect(screen.getByText('3').parentElement).toHaveClass('text-dex-ink-muted');
  });

  it('should show a weekend day of another month in red', () => {
    // When
    renderNumber({ ...DAY, date: '2026-12-06', inMonth: false, isWeekend: true });

    // Then
    expect(screen.getByText('6').parentElement).toHaveClass('text-dex-red-text');
  });
});
