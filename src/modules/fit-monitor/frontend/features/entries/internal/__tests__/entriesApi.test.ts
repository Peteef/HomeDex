import { fakeApi, ok } from '#platform/frontend/testing';
import { describe, expect, it } from 'vitest';
import {
  ALEX,
  NEWEST,
  ROBIN,
  ROBIN_ENTRY,
  ROUTES,
  TODAY,
} from '../../../../../shared/__tests__/fixtures.ts';
import { YOU } from '../../owner.ts';
import { deleteEntry, fetchEntries, fetchUsers, saveEntry } from '../entriesApi.ts';

describe('entries API', () => {
  it('should fetch your entries when no account is given', async () => {
    // Given
    fakeApi({ [ROUTES.ownEntries]: ok({ today: TODAY, user: ALEX, entries: [NEWEST] }) });

    // When / Then
    expect(await fetchEntries(YOU)).toEqual({ today: TODAY, user: ALEX, entries: [NEWEST] });
  });

  it('should fetch the entries of the given account', async () => {
    // Given
    fakeApi({ [ROUTES.robinEntries]: ok({ today: TODAY, user: ROBIN, entries: [ROBIN_ENTRY] }) });

    // When / Then
    expect(await fetchEntries(2)).toEqual({ today: TODAY, user: ROBIN, entries: [ROBIN_ENTRY] });
  });

  it('should reject when the server answers with an error', async () => {
    // Given
    fakeApi({});

    // When / Then
    await expect(fetchEntries(9)).rejects.toThrow('404');
  });

  it('should fetch the shown users', async () => {
    // Given
    fakeApi({ [ROUTES.users]: ok({ users: [ALEX, ROBIN] }) });

    // When / Then
    expect(await fetchUsers()).toEqual({ users: [ALEX, ROBIN] });
  });

  it('should put the weight and the note at the entry date', async () => {
    // Given
    const api = fakeApi({ [ROUTES.putNewest]: { status: 204 } });

    // When
    await saveEntry({ date: '2026-12-08', weightKg: 112.4, note: null });

    // Then
    expect(api.callsTo(ROUTES.putNewest)[0]?.body).toEqual({ weightKg: 112.4, note: null });
  });

  it('should delete the entry at the date', async () => {
    // Given
    const api = fakeApi({ [ROUTES.deleteNewest]: { status: 204 } });

    // When
    await deleteEntry('2026-12-08');

    // Then
    expect(api.callsTo(ROUTES.deleteNewest)).toHaveLength(1);
  });
});
