import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { rejectInvalidDate } from '../params.ts';

const app = (): express.Express => {
  const router = express.Router();
  router.param('date', rejectInvalidDate);

  router.get('/entries/:date', (req, res) => {
    res.json({ date: req.params.date });
  });

  return express().use(router);
};

describe('params', () => {
  describe('rejectInvalidDate', () => {
    it('should pass a calendar date on', async () => {
      // When
      const response = await request(app()).get('/entries/2026-06-08');

      // Then
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ date: '2026-06-08' });
    });

    it.each(['2026-02-30', '2026-6-8', 'today', '2026-06-08T00:00'])(
      'should answer 400 when the date is %s',
      async (date) => {
        // When
        const response = await request(app()).get(`/entries/${date}`);

        // Then
        expect(response.status).toBe(400);
        expect(response.body).toEqual({ error: 'Invalid date' });
      },
    );
  });
});
