import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { domainServices } from '../../src/platform/backend/domain/services.ts';
import { FAST_ARGON2 } from '../../src/platform/backend/infrastructure/__tests__/helpers.ts';
import { openStorage } from '../../src/platform/backend/infrastructure/storage/index.ts';

const SCRIPT = path.join(import.meta.dirname, '..', 'dev-data.ts');

const workDirs: string[] = [];

const newWorkDir = (): string => {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'homedex-dev-data-'));
  workDirs.push(workDir);
  return workDir;
};

const dataDirOf = (workDir: string): string => path.join(workDir, 'data');

// Runs the real script on the repository's modules in an empty working folder, so no .env file
// of the repo leaks in. Its stdin is not a terminal.
const runScript = (args: string[], workDir = newWorkDir(), env: NodeJS.ProcessEnv = {}) => {
  const result = spawnSync('node', [SCRIPT, ...args], {
    cwd: workDir,
    env: { ...process.env, NODE_ENV: 'development', DATA_DIR: dataDirOf(workDir), ...env },
    encoding: 'utf8',
  });

  return {
    status: result.status,
    output: result.stdout + result.stderr,
  };
};

const NO_PARTNER_ART = () => [];

const createAccount = async (workDir: string, username: string): Promise<void> => {
  const db = openStorage(dataDirOf(workDir));

  try {
    await domainServices(db, {
      sessionTtlDays: 1,
      availablePartnerSlots: NO_PARTNER_ART,
      argon2Params: FAST_ARGON2,
    }).accounts.create(username, 'test12345');
  } finally {
    db.close();
  }
};

const usernamesIn = (workDir: string): string[] => {
  const db = openStorage(dataDirOf(workDir));

  try {
    return domainServices(db, { sessionTtlDays: 1, availablePartnerSlots: NO_PARTNER_ART })
      .accounts.list()
      .map(({ username }) => username);
  } finally {
    db.close();
  }
};

describe('dev data', () => {
  afterEach(() => {
    for (const workDir of workDirs.splice(0)) {
      fs.rmSync(workDir, { recursive: true, force: true });
    }
  });

  it('should print the usage and fail when the command is unknown', () => {
    // When
    const { status, output } = runScript(['plant']);

    // Then
    expect(status).toBe(1);
    expect(output).toContain('Usage: npm run dev-data -- <command> [options]');
  });

  it('should refuse and create no database when it runs in production', () => {
    // Given
    const workDir = newWorkDir();

    // When
    const { status, output } = runScript(['seed'], workDir, { NODE_ENV: 'production' });

    // Then
    expect(status).toBe(1);
    expect(output).toContain('Mock data is never added to or wiped from a production database');
    expect(fs.existsSync(dataDirOf(workDir))).toBe(false);
  });

  it('should fail when it seeds a database without accounts', () => {
    // When
    const { status, output } = runScript(['seed']);

    // Then
    expect(status).toBe(1);
    expect(output).toContain('Mock data needs an account to act as');
  });

  it('should seed, wipe the mock data and keep the accounts when an account exists', async () => {
    // Given
    const workDir = newWorkDir();
    await createAccount(workDir, 'Tester');

    // When
    const seeded = runScript(['seed'], workDir);
    const wiped = runScript(['wipe'], workDir);

    // Then
    expect(seeded.status).toBe(0);
    expect(wiped.status).toBe(0);
    expect(usernamesIn(workDir)).toEqual(['Tester']);
  });

  it('should delete all module data and keep the accounts when it is told --yes', async () => {
    // Given
    const workDir = newWorkDir();
    await createAccount(workDir, 'Tester');

    // When
    const { status, output } = runScript(['wipe', '--all', '--yes'], workDir);

    // Then
    expect(status).toBe(0);
    expect(output).toMatch(/: emptied \d+ tables?/);
    expect(usernamesIn(workDir)).toEqual(['Tester']);
  });

  it('should fail when it would delete all data without --yes or a terminal', () => {
    // When
    const { status, output } = runScript(['wipe', '--all']);

    // Then
    expect(status).toBe(1);
    expect(output).toContain('Add --yes to delete all data without a terminal to confirm in');
  });

  it('should fail and list the modules when the module is unknown', () => {
    // When
    const { status, output } = runScript(['wipe', '--module', 'no-such-module']);

    // Then
    expect(status).toBe(1);
    expect(output).toContain('No enabled module "no-such-module"; the modules are:');
  });
});
