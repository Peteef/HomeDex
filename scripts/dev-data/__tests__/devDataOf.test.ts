import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { devDataOf } from '../devDataOf.ts';
import { DevDataError } from '../errors.ts';
import { devData as notesDevData } from './fixtures/notes/backend/dev-data/index.ts';

const FIXTURES_DIR = path.join(import.meta.dirname, 'fixtures');

describe('devDataOf', () => {
  it("should return the module's devData when it has a dev-data entry", async () => {
    // When / Then
    await expect(devDataOf(path.join(FIXTURES_DIR, 'notes'))).resolves.toBe(notesDevData);
  });

  it('should return null when the module has no dev-data entry', async () => {
    // When / Then
    await expect(devDataOf(path.join(FIXTURES_DIR, 'missing'))).resolves.toBeNull();
  });

  it('should throw when the entry does not export seed and wipe', async () => {
    // When / Then
    await expect(devDataOf(path.join(FIXTURES_DIR, 'broken'))).rejects.toThrow(
      new DevDataError(
        'backend/dev-data/index.ts of module "broken" must export devData with seed and wipe',
      ),
    );
  });
});
