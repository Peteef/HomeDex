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

const PARTNERS = '/api/partners';

describe('partners API', () => {
  let assetsDir: string;
  let ctx: TestApp;
  let lee: string;

  const get = (cookie: string): request.Test =>
    request(ctx.app).get(PARTNERS).set('Cookie', cookie);

  beforeEach(async () => {
    assetsDir = assetsDirWithPartners(3, 12);
    ctx = createTestApp({}, { assetsDir });
    await createTestUser(ctx.db, 'Lee');
    lee = await sessionCookieFor(ctx.app, 'Lee');
  });

  afterEach(() => {
    removeAssetsDir(assetsDir);
  });

  describe('GET /api/partners', () => {
    it('should answer 401 without a session', async () => {
      // When
      const response = await request(ctx.app).get(PARTNERS);

      // Then
      expect(response.status).toBe(401);
    });

    it('should list the slots that have partner art', async () => {
      // When
      const response = await get(lee);

      // Then
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ slots: [3, 12] });
    });

    it('should list new art without a restart', async () => {
      // Given
      fs.writeFileSync(path.join(assetsDir, 'partners', 'partner-05.webp'), '');

      // When
      const response = await get(lee);

      // Then
      expect(response.body).toEqual({ slots: [3, 5, 12] });
    });
  });
});
