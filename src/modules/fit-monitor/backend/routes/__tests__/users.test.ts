import path from 'node:path';
import { moduleTestApp } from '#platform/backend/testing';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

const MODULE_DIR = path.resolve(import.meta.dirname, '../../..');
const USERS = '/api/m/fit-monitor/users';
const ENTRIES = '/api/m/fit-monitor/entries';

const start = async () => {
  const { app, signIn } = await moduleTestApp(MODULE_DIR, { today: () => '2026-06-08' });

  const usersFor = async (username: string) =>
    request(app)
      .get(USERS)
      .set('Cookie', await signIn(username));

  const addEntry = async (username: string) =>
    request(app)
      .put(`${ENTRIES}/2026-06-08`)
      .set('Cookie', await signIn(username))
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ weightKg: 80, note: null }));

  return {
    app,
    signIn,
    usersFor,
    addEntry,
  };
};

describe('users routes', () => {
  describe('GET /users', () => {
    it('should keep the users behind the login', async () => {
      // Given
      const { app } = await start();

      // When
      const response = await request(app).get(USERS);

      // Then
      expect(response.status).toBe(401);
    });

    it('should answer the users with entries and the signed-in user', async () => {
      // Given
      const { signIn, usersFor, addEntry } = await start();
      await signIn('Alex');
      await addEntry('Sam');
      await signIn('Robin');

      // When
      const response = await usersFor('Robin');

      // Then
      expect(response.status).toBe(200);

      expect(response.body).toEqual({
        users: [
          { id: 2, username: 'Sam', isYou: false, colour: 2, partnerSlot: null },
          { id: 3, username: 'Robin', isYou: true, colour: 3, partnerSlot: null },
        ],
      });
    });
  });
});
