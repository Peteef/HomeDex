import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CalendarDay } from '../../../../features/calendar/index.ts';
import { ALOE, CLOVER, FERN, IVY } from '../../__tests__/calendarFixtures.ts';
import { PhoneDayMarker } from '../PhoneDayMarker.tsx';

const DAY: CalendarDay = {
  date: '2026-11-20',
  inMonth: true,
  isToday: true,
  isPast: false,
  isWeekend: false,
  plants: [],
  watered: [],
};

describe('PhoneDayMarker', () => {
  it('should count the plants to water and the watered ones, in the neutral style', () => {
    // When
    render(<PhoneDayMarker day={{ ...DAY, plants: [ALOE, IVY], watered: [CLOVER] }} />);

    // Then
    expect(screen.getByText('3')).toHaveClass('bg-dex-surface', 'text-dex-ink');
  });

  it('should be red when a plant of the day is overdue', () => {
    // When
    render(<PhoneDayMarker day={{ ...DAY, plants: [FERN, ALOE] }} />);

    // Then
    expect(screen.getByText('2')).toHaveClass('bg-dex-red-soft', 'text-dex-red-text');
  });
});
