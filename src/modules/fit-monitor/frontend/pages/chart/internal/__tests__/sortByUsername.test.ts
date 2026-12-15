import { describe, expect, it } from 'vitest';
import {
  ALEX_ON_CHART,
  ROBIN_ON_CHART,
  SAM_WITHOUT_ENTRIES,
} from '../../../../../shared/__tests__/fixtures.ts';
import { sortByUsername } from '../sortByUsername.ts';

describe('sortByUsername', () => {
  it('should sort by folded username', () => {
    // Given
    const users = [
      { ...ROBIN_ON_CHART, username: 'Łucja' },
      { ...SAM_WITHOUT_ENTRIES, username: 'adam' },
      { ...ALEX_ON_CHART, username: 'Ewa' },
    ];

    // When
    const sorted = sortByUsername(users);

    // Then
    expect(sorted.map(({ username }) => username)).toEqual(['adam', 'Ewa', 'Łucja']);
  });

  it('should sort by id when the usernames differ only in case', () => {
    // Given
    const users = [
      { ...ROBIN_ON_CHART, username: 'zoe' },
      { ...ALEX_ON_CHART, username: 'Zoe' },
    ];

    // When
    const sorted = sortByUsername(users);

    // Then
    expect(sorted.map(({ id }) => id)).toEqual([1, 2]);
  });

  it('should sort by id when the usernames differ only in accents', () => {
    // Given
    const users = [
      { ...ROBIN_ON_CHART, username: 'Emile' },
      { ...ALEX_ON_CHART, username: 'Émile' },
    ];

    // When
    const sorted = sortByUsername(users);

    // Then
    expect(sorted.map(({ id }) => id)).toEqual([1, 2]);
  });

  it('should not move your own user to the front', () => {
    // Given
    const users = [
      { ...ROBIN_ON_CHART, isYou: true },
      { ...ALEX_ON_CHART, isYou: false },
    ];

    // When
    const sorted = sortByUsername(users);

    // Then
    expect(sorted.map(({ username }) => username)).toEqual(['Alex', 'Robin']);
  });
});
