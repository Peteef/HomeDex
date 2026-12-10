import path from 'node:path';
import { moduleTestApp } from '#platform/backend/testing';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

const MODULE_DIR = path.resolve(import.meta.dirname, '../../..');
const CHART = '/api/m/fit-monitor/chart';
const ENTRIES = '/api/m/fit-monitor/entries';
const TODAY = '2026-07-02';

const start = async () => {
  const { app, signIn } = await moduleTestApp(MODULE_DIR, { today: () => TODAY });
  const cookie = await signIn('Alex');

  const get = (query = '') => request(app).get(`${CHART}${query}`).set('Cookie', cookie);

  const addEntry = (date: string, weightKg: number) =>
    request(app)
      .put(`${ENTRIES}/${date}`)
      .set('Cookie', cookie)
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ weightKg, note: null }));

  return {
    app,
    get,
    addEntry,
  };
};

describe('chart routes', () => {
  describe('GET /chart', () => {
    it('should answer 401 without a session', async () => {
      // Given
      const { app } = await start();

      // When
      const response = await request(app).get(CHART);

      // Then
      expect(response.status).toBe(401);
    });

    it('should default to 3M', async () => {
      // Given
      const { get } = await start();

      // When
      const response = await get();

      // Then
      expect(response.status).toBe(200);

      expect(response.body).toMatchObject({
        today: '2026-07-02',
        period: { key: '3M', from: '2026-04-02', to: '2026-07-02' },
      });
    });

    it("should answer the signed-in user's chart when the period is given", async () => {
      // Given
      const { get, addEntry } = await start();
      await addEntry('2026-01-02', 129);
      await addEntry('2026-07-02', 110.6);

      // When
      const response = await get('?period=1Y');

      // Then
      expect(response.status).toBe(200);

      expect(response.body).toEqual({
        today: '2026-07-02',
        period: { key: '1Y', from: '2025-07-02', to: '2026-07-02' },
        users: [
          {
            id: 1,
            username: 'Alex',
            isYou: true,
            colour: 1,
            partnerSlot: null,
            entries: [
              { date: '2026-01-02', weightKg: 129, note: null, changeKg: null },
              { date: '2026-07-02', weightKg: 110.6, note: null, changeKg: -18.4 },
            ],
            trend: [
              { date: '2026-01-02', weightKg: 129 },
              { date: '2026-07-02', weightKg: 110.6 },
            ],
            stats: {
              latest: { date: '2026-07-02', weightKg: 110.6 },
              first: { date: '2026-01-02', weightKg: 129 },
              changeKg: -18.4,
              changePercent: -14.3,
              averagePerMonthKg: -3.1,
              lowest: { date: '2026-07-02', weightKg: 110.6 },
              highest: { date: '2026-01-02', weightKg: 129 },
            },
            lastEntryOn: '2026-07-02',
            daysSinceLastEntry: 0,
          },
        ],
      });
    });

    it('should refuse an unknown period with 400', async () => {
      // Given
      const { get } = await start();

      // When
      const response = await get('?period=2W');

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'The period is not one of 1M, 3M, 6M, 1Y, All' });
    });

    it.each(['?period[]=1Y', '?Period=1Y'])(
      'should refuse another query key with 400 when the query is %s',
      async (query) => {
        // Given
        const { get } = await start();

        // When
        const response = await get(query);

        // Then
        expect(response.status).toBe(400);
        expect(response.body).toEqual({ error: 'Invalid period' });
      },
    );

    it('should refuse a repeated period with 400', async () => {
      // Given
      const { get } = await start();

      // When
      const response = await get('?period=1M&period=3M');

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Invalid period' });
    });
  });
});
