import { describe, expect, it } from 'vitest';
import {
  ALEX_ON_CHART,
  ROBIN_ON_CHART,
  SAM_WITHOUT_ENTRIES,
} from '../../../../../shared/__tests__/fixtures.ts';
import { hasAnyEntry, hasEntriesInPeriod, hasSingleEntryInPeriod } from '../chartUsers.ts';

describe('chart users', () => {
  describe('hasAnyEntry', () => {
    it('should tell whether the user has ever weighed in', () => {
      // When / Then
      expect(hasAnyEntry(ALEX_ON_CHART)).toBe(true);
      expect(hasAnyEntry(SAM_WITHOUT_ENTRIES)).toBe(false);
    });

    it('should count an entry before the period', () => {
      // When / Then
      expect(hasAnyEntry({ ...ALEX_ON_CHART, entries: [] })).toBe(true);
    });
  });

  describe('hasEntriesInPeriod', () => {
    it('should tell whether the user has entries in the period', () => {
      // When / Then
      expect(hasEntriesInPeriod(ALEX_ON_CHART)).toBe(true);
      expect(hasEntriesInPeriod({ ...ALEX_ON_CHART, entries: [] })).toBe(false);
    });
  });

  describe('hasSingleEntryInPeriod', () => {
    it('should tell whether the user has exactly one entry in the period', () => {
      // When / Then
      expect(hasSingleEntryInPeriod(ROBIN_ON_CHART)).toBe(true);
      expect(hasSingleEntryInPeriod(ALEX_ON_CHART)).toBe(false);
      expect(hasSingleEntryInPeriod(SAM_WITHOUT_ENTRIES)).toBe(false);
    });
  });
});
