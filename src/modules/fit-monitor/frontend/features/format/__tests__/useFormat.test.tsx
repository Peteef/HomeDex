import { act, renderHook } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import { useFormat } from '../index.ts';

const inPolish = async () => {
  await act(() => i18next.changeLanguage('pl'));
};

describe('useFormat', () => {
  describe('formatWeight', () => {
    it('should show one decimal and kg in English', () => {
      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatWeight(127.7)).toBe('127.7 kg');
      expect(result.current.formatWeight(80)).toBe('80.0 kg');
    });

    it('should show a decimal comma in Polish', async () => {
      // Given
      await inPolish();

      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatWeight(127.7)).toBe('127,7 kg');
    });
  });

  describe('formatWeightNumber', () => {
    it('should show the number alone with one decimal in English', () => {
      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatWeightNumber(80)).toBe('80.0');
    });

    it('should show the number alone with a decimal comma in Polish', async () => {
      // Given
      await inPolish();

      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatWeightNumber(127.7)).toBe('127,7');
    });
  });

  describe('formatWholeWeightNumber', () => {
    it('should show the number alone without a decimal', () => {
      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatWholeWeightNumber(80)).toBe('80');
    });
  });

  describe('formatChange', () => {
    it('should show a loss with the minus sign and a gain with a plus in English', () => {
      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatChange(-0.4)).toBe('−0.4 kg');
      expect(result.current.formatChange(0.8)).toBe('+0.8 kg');
      expect(result.current.formatChange(0)).toBe('0.0 kg');
    });

    it('should show the minus sign and a decimal comma in Polish', async () => {
      // Given
      await inPolish();

      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatChange(-18.4)).toBe('−18,4 kg');
      expect(result.current.formatChange(0.8)).toBe('+0,8 kg');
    });

    it('should show a dash when there is no change', async () => {
      // Given
      await inPolish();

      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatChange(null)).toBe('—');
    });

    it('should show a dash when there is no change in English', () => {
      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatChange(null)).toBe('—');
    });
  });

  describe('formatChangePercent', () => {
    it('should show the percent with one decimal and its sign in English', () => {
      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatChangePercent(-14.3)).toBe('−14.3%');
      expect(result.current.formatChangePercent(1)).toBe('+1.0%');
      expect(result.current.formatChangePercent(0)).toBe('0.0%');
    });

    it('should show the minus sign and a decimal comma in Polish', async () => {
      // Given
      await inPolish();

      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatChangePercent(-14.3)).toBe('−14,3%');
    });
  });

  describe('formatShortDate', () => {
    it('should show the day, the short month and the year in English', () => {
      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatShortDate('2026-01-02')).toBe('Jan 2, 2026');
    });

    it('should show them in Polish', async () => {
      // Given
      await inPolish();

      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatShortDate('2026-12-08')).toBe('8 gru 2026');
    });
  });

  describe('formatDaysAgo', () => {
    it('should say today, yesterday and the days ago in English', () => {
      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatDaysAgo(0)).toBe('today');
      expect(result.current.formatDaysAgo(1)).toBe('yesterday');
      expect(result.current.formatDaysAgo(9)).toBe('9 days ago');
    });

    it('should say them in Polish', async () => {
      // Given
      await inPolish();

      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatDaysAgo(0)).toBe('dzisiaj');
      expect(result.current.formatDaysAgo(2)).toBe('przedwczoraj');
      expect(result.current.formatDaysAgo(9)).toBe('9 dni temu');
    });
  });

  describe('formatDate', () => {
    it('should show the weekday, day, short month and year in English', () => {
      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatDate('2026-12-08')).toBe('Tue, Dec 8, 2026');
    });

    it('should show the weekday, day, short month and year in Polish', async () => {
      // Given
      await inPolish();

      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatDate('2026-12-08')).toBe('wt., 8 gru 2026');
    });
  });

  describe('formatDayTick', () => {
    it('should show the short month and day', async () => {
      // Given
      const english = renderHook(useFormat).result.current;
      await inPolish();

      // When
      const polish = renderHook(useFormat).result.current;

      // Then
      expect(english.formatDayTick(Date.UTC(2026, 11, 8))).toBe('Dec 8');
      expect(polish.formatDayTick(Date.UTC(2026, 11, 8))).toBe('8 gru');
    });
  });

  describe('formatMonthTick', () => {
    it('should show the short month and the year', async () => {
      // Given
      const english = renderHook(useFormat).result.current;
      await inPolish();

      // When
      const polish = renderHook(useFormat).result.current;

      // Then
      expect(english.formatMonthTick(Date.UTC(2026, 11, 8))).toBe('Dec 2026');
      expect(polish.formatMonthTick(Date.UTC(2026, 11, 8))).toBe('gru 2026');
    });
  });

  describe('formatPeriod', () => {
    it('should show the first and the last day of the period', async () => {
      // Given
      const english = renderHook(useFormat).result.current;
      await inPolish();

      // When
      const polish = renderHook(useFormat).result.current;

      // Then
      expect(english.formatPeriod('2026-09-08', '2026-12-08')).toBe(
        'Sep 8\u2009–\u2009Dec 8, 2026',
      );

      expect(polish.formatPeriod('2026-09-08', '2026-12-08')).toBe('8 wrz–8 gru 2026');
    });

    it('should show one date when the period starts and ends on the same day', () => {
      // When
      const { result } = renderHook(useFormat);

      // Then
      expect(result.current.formatPeriod('2026-12-08', '2026-12-08')).toBe('Dec 8, 2026');
    });
  });

  describe('formatNames', () => {
    it('should join the names as a list of the language', async () => {
      // Given
      const english = renderHook(useFormat).result.current;
      await inPolish();

      // When
      const polish = renderHook(useFormat).result.current;

      // Then
      expect(english.formatNames(['Alex', 'Robin'])).toBe('Alex and Robin');
      expect(english.formatNames(['Alex', 'Robin', 'Sam'])).toBe('Alex, Robin, and Sam');
      expect(polish.formatNames(['Alex', 'Robin', 'Sam'])).toBe('Alex, Robin i Sam');
    });
  });

  it('should share one set of formatters per language', async () => {
    // Given
    const first = renderHook(useFormat).result.current;

    // When
    const second = renderHook(useFormat).result.current;
    await inPolish();
    const polish = renderHook(useFormat).result.current;

    // Then
    expect(second).toBe(first);
    expect(polish).not.toBe(first);
  });
});
