import path from 'node:path';
import { moduleTestApp } from '#platform/backend/testing';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

const MODULE_DIR = path.resolve(import.meta.dirname, '../..');
const ENTRIES = '/api/m/fit-monitor/entries';

const startOn = async (day: string) => {
  let today = day;
  const { app, signIn } = await moduleTestApp(MODULE_DIR, { today: () => today });

  const addWeight = async (username: string, date: string) =>
    request(app)
      .put(`${ENTRIES}/${date}`)
      .set('Cookie', await signIn(username))
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ weightKg: 80, note: null }));

  const countOnBadgeOf = async (username: string): Promise<number | undefined> => {
    const response = await request(app)
      .get('/api/tiles')
      .set('Cookie', await signIn(username));

    const { tiles } = response.body as {
      tiles: { moduleId: string | null; countOnBadge: number }[];
    };

    return tiles.find(({ moduleId }) => moduleId === 'fit-monitor')?.countOnBadge;
  };

  const moveTo = (next: string) => {
    today = next;
  };

  return {
    addWeight,
    countOnBadgeOf,
    moveTo,
  };
};

describe('fit monitor registration', () => {
  it('should show the badge only to the late user', async () => {
    // Given
    const { addWeight, countOnBadgeOf, moveTo } = await startOn('2026-12-01');
    await addWeight('Alex', '2026-12-01');
    await addWeight('Robin', '2026-12-01');
    moveTo('2026-12-08');
    await addWeight('Robin', '2026-12-08');

    // When / Then
    expect(await countOnBadgeOf('Alex')).toBe(1);
    expect(await countOnBadgeOf('Robin')).toBe(0);
  });

  it('should show no badge to a user without entries', async () => {
    // Given
    const { addWeight, countOnBadgeOf, moveTo } = await startOn('2026-12-01');
    await addWeight('Alex', '2026-12-01');
    moveTo('2026-12-08');

    // When / Then
    expect(await countOnBadgeOf('Sam')).toBe(0);
  });

  it('should drop the badge when the late user adds a weight', async () => {
    // Given
    const { addWeight, countOnBadgeOf, moveTo } = await startOn('2026-12-01');
    await addWeight('Alex', '2026-12-01');
    moveTo('2026-12-08');
    const whileLate = await countOnBadgeOf('Alex');

    // When
    await addWeight('Alex', '2026-12-08');

    // Then
    expect([whileLate, await countOnBadgeOf('Alex')]).toEqual([1, 0]);
  });
});
