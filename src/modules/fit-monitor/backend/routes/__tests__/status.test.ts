import path from 'node:path';
import { moduleTestApp } from '#platform/backend/testing';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

const MODULE_DIR = path.resolve(import.meta.dirname, '../../..');
const STATUS = '/api/m/fit-monitor/status';
const ENTRIES = '/api/m/fit-monitor/entries';

const startOn = async (day: string) => {
  let today = day;
  const { app, signIn } = await moduleTestApp(MODULE_DIR, { today: () => today });

  const statusOf = async (username: string) =>
    request(app)
      .get(STATUS)
      .set('Cookie', await signIn(username));

  const addEntry = async (username: string, date: string) =>
    request(app)
      .put(`${ENTRIES}/${date}`)
      .set('Cookie', await signIn(username))
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ weightKg: 80, note: null }));

  const moveTo = (next: string) => {
    today = next;
  };

  return {
    app,
    statusOf,
    addEntry,
    moveTo,
  };
};

describe('status routes', () => {
  describe('GET /status', () => {
    it('should keep the status behind the login', async () => {
      // Given
      const { app } = await startOn('2026-06-08');

      // When
      const response = await request(app).get(STATUS);

      // Then
      expect(response.status).toBe(401);
    });

    it('should answer today and no reminder when the user has no entries', async () => {
      // Given
      const { statusOf } = await startOn('2026-06-08');

      // When
      const response = await statusOf('Alex');

      // Then
      expect(response.status).toBe(200);

      expect(response.body).toEqual({
        today: '2026-06-08',
        lastEntryOn: null,
        daysSinceLastEntry: null,
        reminderDue: false,
      });
    });

    it('should answer a due reminder when the last entry is 7 days old', async () => {
      // Given
      const { statusOf, addEntry, moveTo } = await startOn('2026-12-01');
      await addEntry('Alex', '2026-12-01');
      moveTo('2026-12-08');

      // When
      const response = await statusOf('Alex');

      // Then
      expect(response.body).toEqual({
        today: '2026-12-08',
        lastEntryOn: '2026-12-01',
        daysSinceLastEntry: 7,
        reminderDue: true,
      });
    });

    it("should answer only the signed-in user's status when another user has entries", async () => {
      // Given
      const { statusOf, addEntry } = await startOn('2026-06-08');
      await addEntry('Sam', '2026-05-01');

      // When
      const response = await statusOf('Alex');

      // Then
      expect(response.body).toMatchObject({ lastEntryOn: null, reminderDue: false });
    });
  });
});
