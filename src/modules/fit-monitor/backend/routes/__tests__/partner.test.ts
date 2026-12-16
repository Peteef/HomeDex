import path from 'node:path';
import { moduleTestApp } from '#platform/backend/testing';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { ChartAnswer, ChartUser } from '../../../shared/api.ts';

const MODULE_DIR = path.resolve(import.meta.dirname, '../../..');
const PARTNER = '/api/m/fit-monitor/partner';
const CHART = '/api/m/fit-monitor/chart';
const ENTRIES = '/api/m/fit-monitor/entries';

const TODAY = '2026-07-02';

const start = async () => {
  const { app, signIn } = await moduleTestApp(MODULE_DIR, { today: () => TODAY });

  const put = async (body: string, username = 'Alex') =>
    request(app)
      .put(PARTNER)
      .set('Cookie', await signIn(username))
      .set('Content-Type', 'application/json')
      .send(body);

  const addEntry = async (username: string) =>
    request(app)
      .put(`${ENTRIES}/${TODAY}`)
      .set('Cookie', await signIn(username))
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ weightKg: 80, note: null }));

  const chartUsers = async (username = 'Alex'): Promise<ChartUser[]> => {
    const response = await request(app)
      .get(CHART)
      .set('Cookie', await signIn(username));

    return (response.body as ChartAnswer).users;
  };

  return {
    app,
    put,
    addEntry,
    chartUsers,
  };
};

describe('partner routes', () => {
  describe('PUT /partner', () => {
    it('should answer 401 without a session', async () => {
      // Given
      const { app } = await start();

      // When
      const response = await request(app)
        .put(PARTNER)
        .set('Content-Type', 'application/json')
        .send(JSON.stringify({ slot: 3 }));

      // Then
      expect(response.status).toBe(401);
    });

    it("should save the signed-in user's partner", async () => {
      // Given
      const { put, chartUsers } = await start();

      // When
      const response = await put(JSON.stringify({ slot: 3 }));

      // Then
      expect(response.status).toBe(204);
      expect(await chartUsers()).toMatchObject([{ username: 'Alex', partnerSlot: 3 }]);
    });

    it('should save the partner of the signed-in user only', async () => {
      // Given
      const { put, addEntry, chartUsers } = await start();
      await addEntry('Alex');

      // When
      const response = await put(JSON.stringify({ slot: 3 }), 'Sam');

      // Then
      expect(response.status).toBe(204);

      expect(await chartUsers('Sam')).toMatchObject([
        { username: 'Alex', partnerSlot: null },
        { username: 'Sam', partnerSlot: 3 },
      ]);
    });

    it("should clear the signed-in user's partner when the slot is null", async () => {
      // Given
      const { put, chartUsers } = await start();
      await put(JSON.stringify({ slot: 3 }));

      // When
      const response = await put(JSON.stringify({ slot: null }));

      // Then
      expect(response.status).toBe(204);
      expect(await chartUsers()).toMatchObject([{ username: 'Alex', partnerSlot: null }]);
    });

    it('should answer 400 for an invalid slot', async () => {
      // Given
      const { put } = await start();

      // When
      const response = await put(JSON.stringify({ slot: 13 }));

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'The slot is not from 1 to 12' });
    });

    it.each(['{}', '{"slot":"3"}', '[]'])('should answer 400 when the body is %s', async (body) => {
      // Given
      const { put } = await start();

      // When
      const response = await put(body);

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Invalid partner' });
    });
  });
});
