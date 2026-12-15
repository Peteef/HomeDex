import { fakeApi, ok } from '#platform/frontend/testing';
import { describe, expect, it } from 'vitest';
import { ROUTES } from '../../../../../shared/__tests__/fixtures.ts';
import { importEntries } from '../importApi.ts';

const ROWS = [{ date: '2026-12-01', weightKg: 112.8, note: null }];

describe('import API', () => {
  it('should post the rows and answer the counts', async () => {
    // Given
    const api = fakeApi({ [ROUTES.importEntries]: ok({ added: 1, replaced: 0, unchanged: 0 }) });

    // When
    const answer = await importEntries(ROWS);

    // Then
    expect(answer).toEqual({ added: 1, replaced: 0, unchanged: 0 });
    expect(api.callsTo(ROUTES.importEntries)[0]?.body).toEqual({ rows: ROWS });
  });

  it('should reject when the server answers with an error', async () => {
    // Given
    fakeApi({});

    // When / Then
    await expect(importEntries(ROWS)).rejects.toThrow('404');
  });
});
