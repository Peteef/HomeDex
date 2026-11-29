import { describe, expect, it } from 'vitest';
import type { CalendarDay } from '../../../../features/calendar/index.ts';
import { ALOE, FERN, IVY } from '../../__tests__/calendarFixtures.ts';
import { dayNumberColour, markerClasses, plantNameClasses, weekdayColour } from '../dayStyles.ts';

const DAY: CalendarDay = {
  date: '2026-11-24',
  inMonth: true,
  isToday: false,
  isPast: false,
  isWeekend: false,
  plants: [],
  watered: [],
};

describe('dayStyles', () => {
  describe('dayNumberColour', () => {
    it('should be ink when the day is a weekday of the month', () => {
      // When / Then
      expect(dayNumberColour(DAY)).toBe('text-dex-ink');
    });

    it('should be red when the day is a weekend day of the month', () => {
      // When / Then
      expect(dayNumberColour({ ...DAY, isWeekend: true })).toBe('text-dex-red-text');
    });

    it('should be red when the day is a weekend day of another month', () => {
      // When / Then
      expect(dayNumberColour({ ...DAY, inMonth: false, isWeekend: true })).toBe(
        'text-dex-red-text',
      );
    });

    it('should be muted when the day is a weekday of another month', () => {
      // When / Then
      expect(dayNumberColour({ ...DAY, inMonth: false })).toBe('text-dex-ink-muted');
    });
  });

  describe('weekdayColour', () => {
    it('should be red when the day is a Saturday or a Sunday', () => {
      // When / Then
      expect(weekdayColour({ ...DAY, inMonth: false, isWeekend: true })).toBe('text-dex-red-text');
    });

    it('should be muted when the day is a weekday', () => {
      // When / Then
      expect(weekdayColour(DAY)).toBe('text-dex-ink-muted');
    });
  });

  describe('markerClasses', () => {
    it('should be red when the day has an overdue plant', () => {
      // When / Then
      expect(markerClasses({ ...DAY, plants: [FERN, ALOE] })).toBe(
        'bg-dex-red-soft text-dex-red-text',
      );
    });

    it('should be neutral when no plant of the day is overdue', () => {
      // When / Then
      expect(markerClasses({ ...DAY, plants: [ALOE, IVY] })).toBe('bg-dex-surface text-dex-ink');
    });
  });

  describe('plantNameClasses', () => {
    it('should be red with a red edge when the plant is overdue', () => {
      // When / Then
      expect(plantNameClasses(FERN)).toBe(
        'border-l-2 border-dex-red bg-dex-red-soft text-dex-red-text',
      );
    });

    it('should be plain ink with a water-blue edge when the plant is not overdue', () => {
      // When / Then
      expect(plantNameClasses(ALOE)).toBe('border-l-2 border-dex-blue text-dex-ink');
    });
  });
});
