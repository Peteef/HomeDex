import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  createTestApp,
  createTestUser,
  sessionCookieFor,
} from '../../infrastructure/__tests__/helpers.ts';
import type { TestApp } from '../../infrastructure/__tests__/helpers.ts';

const PARTNER = '/api/partner';

describe('partner API', () => {
  let ctx: TestApp;
  let lee: string;
  let pat: string;

  const get = (cookie: string): request.Test => request(ctx.app).get(PARTNER).set('Cookie', cookie);

  const put = (cookie: string, body: string): request.Test =>
    request(ctx.app)
      .put(PARTNER)
      .set('Cookie', cookie)
      .set('Content-Type', 'application/json')
      .send(body);

  beforeEach(async () => {
    ctx = createTestApp();
    await createTestUser(ctx.db, 'Lee');
    await createTestUser(ctx.db, 'Pat');
    lee = await sessionCookieFor(ctx.app, 'Lee');
    pat = await sessionCookieFor(ctx.app, 'Pat');
  });

  describe('without a session', () => {
    it.each(['get', 'put'] as const)('should answer 401 to %s', async (method) => {
      // When
      const response = await request(ctx.app)
        [method](PARTNER)
        .set('Content-Type', 'application/json')
        .send(JSON.stringify({ slot: 3 }));

      // Then
      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/partner', () => {
    it("should give the signed-in user's partner", async () => {
      // Given
      await put(lee, JSON.stringify({ slot: 3 }));

      // When
      const response = await get(lee);

      // Then
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ slot: 3 });
    });

    it('should give null when the signed-in user has no partner', async () => {
      // When
      const response = await get(lee);

      // Then
      expect(response.body).toEqual({ slot: null });
    });
  });

  describe('PUT /api/partner', () => {
    it('should save the partner of the signed-in user only', async () => {
      // When
      const response = await put(pat, JSON.stringify({ slot: 3 }));

      // Then
      expect(response.status).toBe(204);
      expect((await get(pat)).body).toEqual({ slot: 3 });
      expect((await get(lee)).body).toEqual({ slot: null });
    });

    it("should clear the signed-in user's partner when the slot is null", async () => {
      // Given
      await put(lee, JSON.stringify({ slot: 3 }));

      // When
      const response = await put(lee, JSON.stringify({ slot: null }));

      // Then
      expect(response.status).toBe(204);
      expect((await get(lee)).body).toEqual({ slot: null });
    });

    it.each([0, 13, 2.5])('should answer 400 for slot %s', async (slot) => {
      // When
      const response = await put(lee, JSON.stringify({ slot }));

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'The slot is not from 1 to 12' });
    });

    it.each(['{}', '{"slot":"3"}', '[]'])('should answer 400 when the body is %s', async (body) => {
      // When
      const response = await put(lee, body);

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Invalid partner' });
    });
  });
});
