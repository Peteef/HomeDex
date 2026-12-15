import { fakeApi, ok } from '#platform/frontend/testing';
import { describe, expect, it } from 'vitest';
import { ROUTES, STATUS } from '../../../../../shared/__tests__/fixtures.ts';
import { fetchStatus } from '../statusApi.ts';

describe('status API', () => {
  it('should fetch your status with today', async () => {
    // Given
    fakeApi({ [ROUTES.status]: ok(STATUS) });

    // When / Then
    expect(await fetchStatus()).toEqual({
      today: '2026-12-08',
      lastEntryOn: '2026-12-08',
      daysSinceLastEntry: 0,
      reminderDue: false,
    });
  });
});
