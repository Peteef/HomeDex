import { fakeApi } from '#platform/frontend/testing';
import { describe, expect, it } from 'vitest';
import { ROUTES } from '../../../../../shared/__tests__/fixtures.ts';
import { savePartner } from '../partnerApi.ts';

describe('partner API', () => {
  it('should put the chosen slot', async () => {
    // Given
    const api = fakeApi({ [ROUTES.putPartner]: { status: 204 } });

    // When
    await savePartner(3);

    // Then
    expect(api.callsTo(ROUTES.putPartner)[0]?.body).toEqual({ slot: 3 });
  });

  it('should put null to clear the partner', async () => {
    // Given
    const api = fakeApi({ [ROUTES.putPartner]: { status: 204 } });

    // When
    await savePartner(null);

    // Then
    expect(api.callsTo(ROUTES.putPartner)[0]?.body).toEqual({ slot: null });
  });

  it('should reject when the server answers with an error', async () => {
    // Given
    fakeApi({});

    // When / Then
    await expect(savePartner(3)).rejects.toThrow('404');
  });
});
