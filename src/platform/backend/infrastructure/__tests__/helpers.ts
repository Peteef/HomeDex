import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type Database from 'better-sqlite3';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../app.ts';
import type { LoginLimit } from '../http/auth/loginRateLimit.ts';
import type { LoadedModule } from '../modules/types.ts';
import { loadConfig } from '../config.ts';
import type { Account, Argon2Params, AvailablePartnerSlots } from '../../domain/accounts/index.ts';
import { domainServices } from '../../domain/services.ts';
import type { DomainServices } from '../../domain/services.ts';
import { migratePlatform, openDatabase } from '../storage/index.ts';
import { PARTNER_ART_FOLDER, partnerFileName } from '../../../shared/partners/partnerFiles.ts';

const root = path.resolve(import.meta.dirname, '../../../../..');
const IN_MEMORY = ':memory:';
const SESSION_TTL_DAYS = 365;
const NO_PARTNER_ART: AvailablePartnerSlots = () => [];

export const FAST_ARGON2: Argon2Params = { memory: 8, passes: 1, parallelism: 1 };
export const TEST_PASSWORD = 'correct-horse-battery';

export const createTestDatabase = (): Database.Database => {
  const db = openDatabase(IN_MEMORY);
  migratePlatform(db);
  return db;
};

export interface TestApp {
  app: Express;
  db: Database.Database;
  clock: { now: number };
}

interface TestAppOverrides {
  db?: Database.Database;
  assetsDir?: string;
  loginLimit?: LoginLimit;
  modules?: LoadedModule[];
  now?: () => number;
}

export const createTestApp = (
  env: Record<string, string> = {},
  { db = createTestDatabase(), ...overrides }: TestAppOverrides = {},
): TestApp => {
  const clock = { now: Date.now() };

  const app = createApp({
    config: loadConfig(env),
    storage: db,
    modules: [],
    webDir: path.join(root, 'dist/web'),
    assetsDir: path.join(root, 'assets'),
    argon2Params: FAST_ARGON2,
    now: () => clock.now,
    ...overrides,
  });

  return {
    app,
    db,
    clock,
  };
};

export const testServices = (
  db: Database.Database,
  availablePartnerSlots = NO_PARTNER_ART,
): DomainServices =>
  domainServices(db, {
    sessionTtlDays: SESSION_TTL_DAYS,
    availablePartnerSlots,
    argon2Params: FAST_ARGON2,
  });

export const assetsDirWithPartners = (...slots: number[]): string => {
  const assetsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'homedex-assets-'));
  const partnersDir = path.join(assetsDir, PARTNER_ART_FOLDER);
  fs.mkdirSync(partnersDir);

  slots.forEach((slot) => {
    fs.writeFileSync(path.join(partnersDir, partnerFileName(slot)), '');
  });

  return assetsDir;
};

export const removeAssetsDir = (assetsDir: string): void => {
  fs.rmSync(assetsDir, { recursive: true, force: true });
};

export const createTestUser = (db: Database.Database, username: string): Promise<Account> =>
  testServices(db).accounts.create(username, TEST_PASSWORD);

export const postJson = (app: Express, url: string, body?: unknown): request.Test =>
  request(app)
    .post(url)
    .set('Content-Type', 'application/json')
    .send(JSON.stringify(body ?? {}));

export const sessionCookieFor = async (app: Express, username: string): Promise<string> => {
  const response = await postJson(app, '/api/auth/login', { username, password: TEST_PASSWORD });
  const [cookie] = (response.headers['set-cookie'] as string[] | undefined) ?? [];

  if (!cookie) {
    throw new Error(`Could not sign in as "${username}"`);
  }

  return cookie.split(';')[0] ?? '';
};
