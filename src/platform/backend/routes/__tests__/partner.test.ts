import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  assetsDirWithPartners,
  createTestApp,
  createTestUser,
  removeAssetsDir,
  sessionCookieFor,
} from '../../infrastructure/__tests__/helpers.ts';
import type { TestApp } from '../../infrastructure/__tests__/helpers.ts';

const PARTNER = '/api/partner';
const PARTNERS = '/api/partners';

describe('partner API', () => {
  let assetsDir: string;
  let ctx: TestApp;
  let lee: string;
  let pat: string;

  const get = (url: string, cookie: string): request.Test =>
    request(ctx.app).get(url).set('Cookie', cookie);

  const put = (cookie: string, body: string): request.Test =>
    request(ctx.app)
      .put(PARTNER)
      .set('Cookie', cookie)
      .set('Content-Type', 'application/json')
      .send(body);

  const removeArt = (fileName: string): void => {
    fs.rmSync(path.join(assetsDir, 'partners', fileName));
  };

  beforeEach(async () => {
    assetsDir = assetsDirWithPartners(3, 12);
    ctx = createTestApp({}, { assetsDir });
    await createTestUser(ctx.db, 'Lee');
    await createTestUser(ctx.db, 'Pat');
    lee = await sessionCookieFor(ctx.app, 'Lee');
    pat = await sessionCookieFor(ctx.app, 'Pat');
  });

  afterEach(() => {
    removeAssetsDir(assetsDir);
  });

  describe('without a session', () => {
    it.each([
      ['get', PARTNER],
      ['put', PARTNER],
      ['get', PARTNERS],
    ] as const)('should answer 401 to %s %s', async (method, url) => {
      // When
      const response = await request(ctx.app)
        [method](url)
        .set('Content-Type', 'application/json')
        .send(JSON.stringify({ slot: 3 }));

      // Then
      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/partners', () => {
    it('should list the slots that have partner art', async () => {
      // When
      const response = await get(PARTNERS, lee);

      // Then
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ slots: [3, 12] });
    });

    it('should list new art without a restart', async () => {
      // Given
      fs.writeFileSync(path.join(assetsDir, 'partners', 'partner-05.webp'), '');

      // When
      const response = await get(PARTNERS, lee);

      // Then
      expect(response.body).toEqual({ slots: [3, 5, 12] });
    });
  });

  describe('GET /api/partner', () => {
    it("should give the signed-in user's partner", async () => {
      // Given
      await put(lee, JSON.stringify({ slot: 3 }));

      // When
      const response = await get(PARTNER, lee);

      // Then
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ slot: 3 });
    });

    it('should give null when the signed-in user has no partner', async () => {
      // When
      const response = await get(PARTNER, lee);

      // Then
      expect(response.body).toEqual({ slot: null });
    });

    it('should give null while the art is removed and the partner again when it is back', async () => {
      // Given
      await put(lee, JSON.stringify({ slot: 3 }));

      // When
      removeArt('partner-03.webp');
      const withoutArt = await get(PARTNER, lee);
      fs.writeFileSync(path.join(assetsDir, 'partners', 'partner-03.webp'), '');

      // Then
      expect(withoutArt.body).toEqual({ slot: null });
      expect((await get(PARTNER, lee)).body).toEqual({ slot: 3 });
    });
  });

  describe('PUT /api/partner', () => {
    it('should save the partner of the signed-in user only', async () => {
      // When
      const response = await put(pat, JSON.stringify({ slot: 3 }));

      // Then
      expect(response.status).toBe(204);
      expect((await get(PARTNER, pat)).body).toEqual({ slot: 3 });
      expect((await get(PARTNER, lee)).body).toEqual({ slot: null });
    });

    it("should clear the signed-in user's partner when the slot is null", async () => {
      // Given
      await put(lee, JSON.stringify({ slot: 3 }));

      // When
      const response = await put(lee, JSON.stringify({ slot: null }));

      // Then
      expect(response.status).toBe(204);
      expect((await get(PARTNER, lee)).body).toEqual({ slot: null });
    });

    it('should answer 400 for a slot that has no partner art', async () => {
      // When
      const response = await put(lee, JSON.stringify({ slot: 5 }));

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'There is no partner 5' });
      expect((await get(PARTNER, lee)).body).toEqual({ slot: null });
    });

    it.each([
      '{}',
      '[]',
      '{"slot":0}',
      '{"slot":-1}',
      '{"slot":2.5}',
      '{"slot":"3"}',
      '{"slot":1e300}',
      '{"slot":9007199254740993}',
      '{"slot":"../partner-03.webp"}',
    ])('should answer 400 when the body is %s', async (body) => {
      // When
      const response = await put(lee, body);

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Invalid partner' });
    });
  });
});
