import { describe, expect, it } from 'vitest';
import { fakeApi, ok, status } from '../../../../__tests__/helpers.tsx';
import { fetchPartnerSlots, fetchYourPartner, savePartner } from '../partnerApi.ts';

describe('partner API', () => {
  describe('fetchYourPartner', () => {
    it('should read your partner', async () => {
      // Given
      fakeApi({ 'GET /api/partner': ok({ slot: 4 }) });

      // When / Then
      expect(await fetchYourPartner()).toBe(4);
    });

    it('should read no partner as null', async () => {
      // Given
      fakeApi({ 'GET /api/partner': ok({ slot: null }) });

      // When / Then
      expect(await fetchYourPartner()).toBeNull();
    });
  });

  describe('fetchPartnerSlots', () => {
    it('should read the slots that have art', async () => {
      // Given
      fakeApi({ 'GET /api/partners': ok({ slots: [1, 3, 12] }) });

      // When / Then
      expect(await fetchPartnerSlots()).toEqual([1, 3, 12]);
    });
  });

  describe('savePartner', () => {
    it('should send the chosen slot', async () => {
      // Given
      const api = fakeApi({ 'PUT /api/partner': status(204) });

      // When
      await savePartner(7);

      // Then
      expect(api.callsTo('PUT /api/partner').map(({ body }) => body)).toEqual([{ slot: 7 }]);
    });

    it('should send null to clear the partner', async () => {
      // Given
      const api = fakeApi({ 'PUT /api/partner': status(204) });

      // When
      await savePartner(null);

      // Then
      expect(api.callsTo('PUT /api/partner').map(({ body }) => body)).toEqual([{ slot: null }]);
    });

    it('should report a failed save', async () => {
      // Given
      fakeApi({ 'PUT /api/partner': status(500) });

      // When / Then
      await expect(savePartner(7)).rejects.toMatchObject({ status: 500 });
    });
  });
});
