import { describe, expect, it } from 'vitest';
import {
  ALEX_ON_CHART,
  ROBIN_ON_CHART,
  SAM_WITHOUT_ENTRIES,
} from '../../../../../shared/__tests__/fixtures.ts';
import { dexOrder, formatDexNo } from '../dexOrder.ts';

describe('dex order', () => {
  describe('dexOrder', () => {
    it('should sort by folded username', () => {
      // Given
      const users = [
        { ...ROBIN_ON_CHART, username: 'Łucja' },
        { ...SAM_WITHOUT_ENTRIES, username: 'adam' },
        { ...ALEX_ON_CHART, username: 'Ewa' },
      ];

      // When
      const ordered = dexOrder(users);

      // Then
      expect(ordered.map(({ user }) => user.username)).toEqual(['adam', 'Ewa', 'Łucja']);
    });

    it('should sort by id when the usernames differ only in case', () => {
      // Given
      const users = [
        { ...ROBIN_ON_CHART, username: 'zoe' },
        { ...ALEX_ON_CHART, username: 'Zoe' },
      ];

      // When
      const ordered = dexOrder(users);

      // Then
      expect(ordered.map(({ user }) => user.id)).toEqual([1, 2]);
    });

    it('should sort by id when the usernames differ only in accents', () => {
      // Given
      const users = [
        { ...ROBIN_ON_CHART, username: 'Emile' },
        { ...ALEX_ON_CHART, username: 'Émile' },
      ];

      // When
      const ordered = dexOrder(users);

      // Then
      expect(ordered.map(({ user }) => user.id)).toEqual([1, 2]);
    });

    it('should number from 1 in that order', () => {
      // Given
      const users = [ROBIN_ON_CHART, SAM_WITHOUT_ENTRIES, ALEX_ON_CHART];

      // When
      const ordered = dexOrder(users);

      // Then
      expect(ordered.map(({ dexNo, user }) => [dexNo, user.username])).toEqual([
        [1, 'Alex'],
        [2, 'Robin'],
        [3, 'Sam'],
      ]);
    });

    it('should not move your own card to the front', () => {
      // Given
      const users = [
        { ...ROBIN_ON_CHART, isYou: true },
        { ...ALEX_ON_CHART, isYou: false },
      ];

      // When
      const ordered = dexOrder(users);

      // Then
      expect(ordered.map(({ user }) => user.username)).toEqual(['Alex', 'Robin']);
    });
  });

  describe('formatDexNo', () => {
    it('should pad to three digits', () => {
      // When / Then
      expect(formatDexNo(1)).toBe('001');
      expect(formatDexNo(42)).toBe('042');
    });

    it('should keep four digits', () => {
      // When / Then
      expect(formatDexNo(1000)).toBe('1000');
    });
  });
});
