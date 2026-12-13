import { act, renderHook } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import { useChartFormat } from '../useChartFormat.ts';

const DECEMBER_8 = Date.UTC(2026, 11, 8);
const THIN_SPACE = '\u2009';

const inPolish = async () => {
  await act(() => i18next.changeLanguage('pl'));
};

describe('useChartFormat', () => {
  describe('tickFormatOf', () => {
    it('should show the short month and day for periods up to six months', () => {
      // When
      const { result } = renderHook(useChartFormat);

      // Then
      expect(result.current.tickFormatOf('1M')(DECEMBER_8)).toBe('Dec 8');
      expect(result.current.tickFormatOf('3M')(DECEMBER_8)).toBe('Dec 8');
      expect(result.current.tickFormatOf('6M')(DECEMBER_8)).toBe('Dec 8');
    });

    it('should show the month and year for 1Y and All', () => {
      // When
      const { result } = renderHook(useChartFormat);

      // Then
      expect(result.current.tickFormatOf('1Y')(DECEMBER_8)).toBe('Dec 2026');
      expect(result.current.tickFormatOf('All')(DECEMBER_8)).toBe('Dec 2026');
    });

    it('should show Polish months in Polish', async () => {
      // Given
      await inPolish();

      // When
      const { result } = renderHook(useChartFormat);

      // Then
      expect(result.current.tickFormatOf('3M')(DECEMBER_8)).toBe('8 gru');
      expect(result.current.tickFormatOf('1Y')(DECEMBER_8)).toBe('gru 2026');
    });
  });

  describe('formatAxisWeight', () => {
    it('should show one decimal in English and a decimal comma in Polish', async () => {
      // Given
      const english = renderHook(useChartFormat).result.current;
      await inPolish();

      // When
      const polish = renderHook(useChartFormat).result.current;

      // Then
      expect(english.formatAxisWeight(112)).toBe('112.0');
      expect(polish.formatAxisWeight(112)).toBe('112,0');
    });
  });

  describe('formatNames', () => {
    it('should join the names as a list of the language', async () => {
      // Given
      const english = renderHook(useChartFormat).result.current;
      await inPolish();

      // When
      const polish = renderHook(useChartFormat).result.current;

      // Then
      expect(english.formatNames(['Alex', 'Robin'])).toBe('Alex and Robin');
      expect(english.formatNames(['Alex', 'Robin', 'Sam'])).toBe('Alex, Robin, and Sam');
      expect(polish.formatNames(['Alex', 'Robin', 'Sam'])).toBe('Alex, Robin i Sam');
    });
  });

  describe('formatPeriod', () => {
    it('should show the first and the last day of the period', async () => {
      // Given
      const english = renderHook(useChartFormat).result.current;
      await inPolish();

      // When
      const polish = renderHook(useChartFormat).result.current;

      // Then
      expect(english.formatPeriod('2026-09-08', '2026-12-08')).toBe(
        `Sep 8${THIN_SPACE}–${THIN_SPACE}Dec 8, 2026`,
      );

      expect(polish.formatPeriod('2026-09-08', '2026-12-08')).toBe('8 wrz–8 gru 2026');
    });
  });
});
