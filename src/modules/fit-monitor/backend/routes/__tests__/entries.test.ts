import path from 'node:path';
import { moduleTestApp } from '#platform/backend/testing';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

const MODULE_DIR = path.resolve(import.meta.dirname, '../../..');
const ENTRIES = '/api/m/fit-monitor/entries';
const TODAY = '2026-06-08';
const IMPORT = `${ENTRIES}/import`;

interface ShownUserBody {
  id: number;
  username: string;
}

interface EntriesBody {
  today: string;
  user: ShownUserBody;
  entries: { date: string; weightKg: number; note: string | null; changeKg: number | null }[];
}

const start = async () => {
  const { app, signIn } = await moduleTestApp(MODULE_DIR, { today: () => TODAY });

  const as = async (username: string) => {
    const cookie = await signIn(username);

    const get = (query = '') => request(app).get(`${ENTRIES}${query}`).set('Cookie', cookie);

    const write = (method: 'put' | 'post' | 'delete', url: string, body: unknown = {}) =>
      request(app)
        [method](url)
        .set('Cookie', cookie)
        .set('Content-Type', 'application/json')
        .send(JSON.stringify(body));

    const put = (date: string, body: unknown, query = '') =>
      write('put', `${ENTRIES}/${date}${query}`, body);

    const del = (date: string) => write('delete', `${ENTRIES}/${date}`);

    const importRows = (body: unknown) => write('post', IMPORT, body);

    const entries = async () => ((await get()).body as EntriesBody).entries;

    const id = async () => ((await get()).body as EntriesBody).user.id;

    return {
      get,
      put,
      del,
      importRows,
      entries,
      id,
    };
  };

  return {
    app,
    as,
  };
};

describe('entries routes', () => {
  describe('GET /entries', () => {
    it('should keep the entries behind the login', async () => {
      // Given
      const { app } = await start();

      // When
      const response = await request(app).get(ENTRIES);

      // Then
      expect(response.status).toBe(401);
    });

    it("should answer the signed-in user's entries newest first when no account is given", async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');
      await alex.put('2026-06-01', { weightKg: 100, note: null });
      await alex.put('2026-06-08', { weightKg: 99.5, note: 'Leg day' });

      // When
      const response = await alex.get();

      // Then
      expect(response.status).toBe(200);

      expect(response.body).toEqual({
        today: '2026-06-08',
        user: { id: 1, username: 'Alex', isYou: true, colour: 1, partnerSlot: null },
        entries: [
          { date: '2026-06-08', weightKg: 99.5, note: 'Leg day', changeKg: -0.5 },
          { date: '2026-06-01', weightKg: 100, note: null, changeKg: null },
        ],
      });
    });

    it('should answer an empty list when the signed-in user has no entries', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');

      // When
      const response = await alex.get();

      // Then
      expect(response.status).toBe(200);
      expect((response.body as EntriesBody).entries).toEqual([]);
    });

    it("should answer another shown user's entries when the account is given", async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');
      const sam = await as('Sam');
      await sam.put('2026-06-07', { weightKg: 64.2, note: null });

      // When
      const response = await alex.get(`?account=${String(await sam.id())}`);

      // Then
      expect(response.status).toBe(200);

      expect(response.body).toEqual({
        today: '2026-06-08',
        user: { id: 2, username: 'Sam', isYou: false, colour: 2, partnerSlot: null },
        entries: [{ date: '2026-06-07', weightKg: 64.2, note: null, changeKg: null }],
      });
    });

    it('should read an account id with a leading zero as that number', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');

      // When
      const response = await alex.get('?account=01');

      // Then
      expect(response.status).toBe(200);
      expect((response.body as EntriesBody).user.id).toBe(1);
    });

    it('should answer 404 when the account is unknown', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');

      // When
      const response = await alex.get('?account=99');

      // Then
      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'No shown user with id 99' });
    });

    it('should answer 404 when the account has no entries and is not the signed-in user', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');
      const sam = await as('Sam');

      // When
      const response = await alex.get(`?account=${String(await sam.id())}`);

      // Then
      expect(response.status).toBe(404);
    });

    it.each(['abc', '0x10', '1e1', '0', '-1', '1.5', '', ' 1', '9007199254740993'])(
      'should answer 400 when the account is %j',
      async (account) => {
        // Given
        const { as } = await start();
        const alex = await as('Alex');

        // When
        const response = await alex.get(`?account=${account}`);

        // Then
        expect(response.status).toBe(400);
        expect(response.body).toEqual({ error: 'Invalid account' });
      },
    );

    it('should answer 400 when the account is given twice', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');

      // When
      const response = await alex.get('?account=1&account=2');

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Invalid account' });
    });
  });

  describe('PUT /entries/:date', () => {
    it('should keep the writes behind the login', async () => {
      // Given
      const { app } = await start();

      // When
      const response = await request(app)
        .put(`${ENTRIES}/${TODAY}`)
        .set('Content-Type', 'application/json')
        .send(JSON.stringify({ weightKg: 80, note: null }));

      // Then
      expect(response.status).toBe(401);
    });

    it('should add the entry and answer 204 when the date is free', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');

      // When
      const response = await alex.put(TODAY, { weightKg: 127.7, note: 'Leg day' });

      // Then
      expect(response.status).toBe(204);

      expect(await alex.entries()).toEqual([
        { date: '2026-06-08', weightKg: 127.7, note: 'Leg day', changeKg: null },
      ]);
    });

    it('should replace weight and note when the date has an entry', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');
      await alex.put(TODAY, { weightKg: 127.7, note: 'Leg day' });

      // When
      const response = await alex.put(TODAY, { weightKg: 126.9, note: null });

      // Then
      expect(response.status).toBe(204);

      expect(await alex.entries()).toEqual([
        { date: '2026-06-08', weightKg: 126.9, note: null, changeKg: null },
      ]);
    });

    it("should write to the signed-in account when another account's entries are open", async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');
      const sam = await as('Sam');
      await sam.put('2026-06-01', { weightKg: 64, note: null });
      const samId = await sam.id();

      // When
      const response = await alex.put(
        TODAY,
        { weightKg: 80, note: null, accountId: samId },
        `?account=${String(samId)}`,
      );

      // Then
      expect(response.status).toBe(204);
      expect((await alex.entries()).map(({ date }) => date)).toEqual(['2026-06-08']);
      expect((await sam.entries()).map(({ date }) => date)).toEqual(['2026-06-01']);
    });

    it('should answer 400 when the date is not a calendar date', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');

      // When
      const response = await alex.put('2026-02-30', { weightKg: 80, note: null });

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Invalid date' });
    });

    it('should answer 400 when the date is after today', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');

      // When
      const response = await alex.put('2026-06-09', { weightKg: 80, note: null });

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'The date is after today' });
      expect(await alex.entries()).toEqual([]);
    });

    it('should answer 400 when the weight is out of range', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');

      // When
      const response = await alex.put(TODAY, { weightKg: 300.1, note: null });

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'The weight or the note is not valid' });
    });

    it.each([
      { case: 'no note', body: { weightKg: 80 } },
      { case: 'no weight', body: { note: null } },
      { case: 'a weight as text', body: { weightKg: '80', note: null } },
    ])('should answer 400 when the body has $case', async ({ body }) => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');

      // When
      const response = await alex.put(TODAY, body);

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Invalid entry' });
    });
  });

  describe('POST /entries/import', () => {
    it('should keep the import behind the login', async () => {
      // Given
      const { app } = await start();

      // When
      const response = await request(app)
        .post(IMPORT)
        .set('Content-Type', 'application/json')
        .send(JSON.stringify({ rows: [] }));

      // Then
      expect(response.status).toBe(401);
    });

    it('should answer the counts and save the rows to the signed-in account', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');
      await alex.put('2026-06-01', { weightKg: 100, note: null });
      await alex.put('2026-06-02', { weightKg: 99.5, note: null });

      // When
      const response = await alex.importRows({
        rows: [
          { date: '2026-06-01', weightKg: 100, note: null },
          { date: '2026-06-02', weightKg: 99, note: 'Long walk' },
          { date: '2026-06-03', weightKg: 98.5, note: null },
        ],
      });

      // Then
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ added: 1, replaced: 1, unchanged: 1 });

      expect(await alex.entries()).toEqual([
        { date: '2026-06-03', weightKg: 98.5, note: null, changeKg: -0.5 },
        { date: '2026-06-02', weightKg: 99, note: 'Long walk', changeKg: -1 },
        { date: '2026-06-01', weightKg: 100, note: null, changeKg: null },
      ]);
    });

    it('should accept 5000 rows with 200-character notes', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');
      const today = Temporal.PlainDate.from(TODAY);

      const rows = Array.from({ length: 5000 }, (_, daysBack) => ({
        date: today.subtract({ days: daysBack }).toString(),
        weightKg: 127.7,
        note: 'a'.repeat(200),
      }));

      // When
      const response = await alex.importRows({ rows });

      // Then
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ added: 5000, replaced: 0, unchanged: 0 });
    });

    it('should answer 413 above the body limit', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');

      // When
      const response = await alex.importRows({ rows: [], padding: 'a'.repeat(2048 * 1024) });

      // Then
      expect(response.status).toBe(413);
    });

    it('should answer 400 and save nothing when a row is invalid', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');

      // When
      const response = await alex.importRows({
        rows: [
          { date: '2026-06-01', weightKg: 100, note: null },
          { date: '2026-06-09', weightKg: 100, note: null },
        ],
      });

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'The date is after today' });
      expect(await alex.entries()).toEqual([]);
    });

    it.each([
      ['no rows', {}],
      ['a row without a date', { rows: [{ weightKg: 100, note: null }] }],
      ['a weight as text', { rows: [{ date: TODAY, weightKg: '100', note: null }] }],
    ])('should answer 400 when the body has %s', async (_, body) => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');

      // When
      const response = await alex.importRows(body);

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Invalid import' });
    });
  });

  describe('DELETE /entries/:date', () => {
    it('should keep the deletes behind the login', async () => {
      // Given
      const { app } = await start();

      // When
      const response = await request(app)
        .delete(`${ENTRIES}/${TODAY}`)
        .set('Content-Type', 'application/json')
        .send('{}');

      // Then
      expect(response.status).toBe(401);
    });

    it('should delete the entry and answer 204', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');
      await alex.put('2026-06-01', { weightKg: 80, note: null });
      await alex.put(TODAY, { weightKg: 79, note: null });

      // When
      const response = await alex.del('2026-06-01');

      // Then
      expect(response.status).toBe(204);
      expect((await alex.entries()).map(({ date }) => date)).toEqual(['2026-06-08']);
    });

    it('should answer 204 when the entry is already gone', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');

      // When
      const response = await alex.del(TODAY);

      // Then
      expect(response.status).toBe(204);
    });

    it("should leave another account's entry on the same date alone", async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');
      const sam = await as('Sam');
      await sam.put(TODAY, { weightKg: 64, note: null });

      // When
      await alex.del(TODAY);

      // Then
      expect((await sam.entries()).map(({ date }) => date)).toEqual(['2026-06-08']);
    });

    it('should answer 400 when the date is not a calendar date', async () => {
      // Given
      const { as } = await start();
      const alex = await as('Alex');

      // When
      const response = await alex.del('yesterday');

      // Then
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Invalid date' });
    });
  });
});
