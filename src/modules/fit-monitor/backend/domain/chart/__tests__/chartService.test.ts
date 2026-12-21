import path from 'node:path';
import type { AccountSummary } from '#platform/backend';
import { moduleTestStorage } from '#platform/backend/testing';
import { describe, expect, it } from 'vitest';
import { entriesService } from '../../entries/index.ts';
import { usersService } from '../../users/index.ts';
import { chartService } from '../chartService.ts';
import { ChartError } from '../errors.ts';

const MODULE_DIR = path.resolve(import.meta.dirname, '../../../..');
const TODAY = '2026-07-02';
const ALEX: AccountSummary = { id: 1, username: 'Alex', partnerSlot: null };
const SAM: AccountSummary = { id: 2, username: 'Sam', partnerSlot: null };
const ROBIN: AccountSummary = { id: 3, username: 'Robin', partnerSlot: null };

const newService = ({ today = TODAY, accounts = [ALEX, SAM, ROBIN] } = {}) => {
  let day = today;
  const storage = moduleTestStorage(MODULE_DIR);
  const entries = entriesService(storage, { today: () => day });
  const users = usersService({ accounts: () => accounts, entries });

  const add = (accountId: number, date: string, weightKg: number, note: string | null = null) => {
    entries.save(accountId, date, { weightKg, note });
  };

  const moveTo = (next: string) => {
    day = next;
  };

  return {
    chart: chartService({ today: () => day, users, entries }),
    add,
    moveTo,
  };
};

describe('chartService', () => {
  describe('chart', () => {
    it('should include every shown user', () => {
      // Given
      const { chart, add } = newService();
      add(SAM.id, '2026-07-01', 64.2);

      // When
      const answer = chart.chart(ROBIN.id, '1M');

      // Then
      expect(answer.users).toMatchObject([
        { id: 2, username: 'Sam', isYou: false, colour: 2, partnerSlot: null },
        { id: 3, username: 'Robin', isYou: true, colour: 3, partnerSlot: null },
      ]);
    });

    it('should give each chart user their partner slot', () => {
      // Given
      const { chart, add } = newService({
        accounts: [
          { ...ALEX, partnerSlot: 3 },
          { ...SAM, partnerSlot: 12 },
        ],
      });

      add(SAM.id, '2026-07-01', 64.2);

      // When
      const answer = chart.chart(ALEX.id, '1M');

      // Then
      expect(answer.users).toMatchObject([
        { id: 1, partnerSlot: 3 },
        { id: 2, partnerSlot: 12 },
      ]);
    });

    it('should answer today and the period range', () => {
      // Given
      const { chart } = newService();

      // When
      const answer = chart.chart(ALEX.id, '3M');

      // Then
      expect(answer.today).toBe('2026-07-02');
      expect(answer.period).toEqual({ key: '3M', from: '2026-04-02', to: '2026-07-02' });
    });

    it('should start All at the earliest entry of any shown user', () => {
      // Given
      const { chart, add } = newService();
      add(ALEX.id, '2026-03-01', 80);
      add(SAM.id, '2025-11-20', 64);

      // When
      const answer = chart.chart(ALEX.id, 'All');

      // Then
      expect(answer.period).toEqual({ key: 'All', from: '2025-11-20', to: '2026-07-02' });
    });

    it('should leave out the entries of an account that is not shown', () => {
      // Given
      const { chart, add } = newService({ accounts: [ALEX, SAM] });
      add(ROBIN.id, '2025-01-01', 70);
      add(ALEX.id, '2026-03-01', 80);

      // When
      const answer = chart.chart(ALEX.id, 'All');

      // Then
      expect(answer.period.from).toBe('2026-03-01');
      expect(answer.users.map(({ id }) => id)).toEqual([1]);
    });

    it('should give the entries, trend and stats of the period', () => {
      // Given
      const { chart, add } = newService({ today: '2026-12-08' });
      add(ALEX.id, '2026-12-01', 100, 'Leg day');
      add(ALEX.id, '2026-12-08', 99);

      // When
      const [alex] = chart.chart(ALEX.id, '1M').users;

      // Then
      expect(alex).toEqual({
        id: 1,
        username: 'Alex',
        isYou: true,
        colour: 1,
        partnerSlot: null,
        entries: [
          { date: '2026-12-01', weightKg: 100, note: 'Leg day', changeKg: null },
          { date: '2026-12-08', weightKg: 99, note: null, changeKg: -1 },
        ],
        trend: [
          { date: '2026-12-01', weightKg: 100 },
          { date: '2026-12-08', weightKg: 99.5 },
        ],
        stats: {
          latest: { date: '2026-12-08', weightKg: 99 },
          first: { date: '2026-12-01', weightKg: 100 },
          changeKg: -1,
          changePercent: -1,
          averagePerMonthKg: -4.3,
          lowest: { date: '2026-12-08', weightKg: 99 },
          highest: { date: '2026-12-01', weightKg: 100 },
        },
        lastEntryOn: '2026-12-08',
        daysSinceLastEntry: 0,
      });
    });

    it('should give a user without entries in the period null stats and their last weigh-in', () => {
      // Given
      const { chart, add } = newService();
      add(ALEX.id, '2026-05-20', 80);

      // When
      const [alex] = chart.chart(ALEX.id, '1M').users;

      // Then
      expect(alex).toMatchObject({
        entries: [],
        trend: [],
        stats: null,
        lastEntryOn: '2026-05-20',
        daysSinceLastEntry: 43,
      });
    });

    it('should give a user without any entries no last weigh-in', () => {
      // Given
      const { chart } = newService();

      // When
      const [alex] = chart.chart(ALEX.id, '1M').users;

      // Then
      expect(alex).toMatchObject({
        entries: [],
        trend: [],
        stats: null,
        lastEntryOn: null,
        daysSinceLastEntry: null,
      });
    });

    it('should give each entry its change against the previous entry when that one is before the period', () => {
      // Given
      const { chart, add } = newService();
      add(ALEX.id, '2026-05-30', 81.2);
      add(ALEX.id, '2026-06-05', 80.4);

      // When
      const [alex] = chart.chart(ALEX.id, '1M').users;

      // Then
      expect(alex?.entries).toEqual([
        { date: '2026-06-05', weightKg: 80.4, note: null, changeKg: -0.8 },
      ]);
    });

    it('should base the trend on entries before the period', () => {
      // Given
      const { chart, add } = newService();
      add(ALEX.id, '2026-06-01', 80);
      add(ALEX.id, '2026-06-03', 79);

      // When
      const [alex] = chart.chart(ALEX.id, '1M').users;

      // Then
      expect(alex?.trend).toEqual([{ date: '2026-06-03', weightKg: 79.5 }]);
      expect(alex?.stats?.first).toEqual({ date: '2026-06-03', weightKg: 79 });
    });

    it("should keep each user's entries, trend and stats apart when two users weigh in", () => {
      // Given
      const { chart, add } = newService();
      add(ALEX.id, '2026-06-20', 80);
      add(SAM.id, '2026-06-21', 60);
      add(ALEX.id, '2026-06-22', 79);
      add(SAM.id, '2026-06-23', 61);

      // When
      const [alex, sam] = chart.chart(ALEX.id, '1M').users;

      // Then
      expect(alex?.entries).toEqual([
        { date: '2026-06-20', weightKg: 80, note: null, changeKg: null },
        { date: '2026-06-22', weightKg: 79, note: null, changeKg: -1 },
      ]);

      expect(sam?.entries).toEqual([
        { date: '2026-06-21', weightKg: 60, note: null, changeKg: null },
        { date: '2026-06-23', weightKg: 61, note: null, changeKg: 1 },
      ]);

      expect(alex?.trend).toEqual([
        { date: '2026-06-20', weightKg: 80 },
        { date: '2026-06-22', weightKg: 79.5 },
      ]);

      expect(sam?.trend).toEqual([
        { date: '2026-06-21', weightKg: 60 },
        { date: '2026-06-23', weightKg: 60.5 },
      ]);

      expect(alex?.stats).toMatchObject({
        first: { date: '2026-06-20', weightKg: 80 },
        latest: { date: '2026-06-22', weightKg: 79 },
      });

      expect(sam?.stats).toMatchObject({
        first: { date: '2026-06-21', weightKg: 60 },
        latest: { date: '2026-06-23', weightKg: 61 },
      });
    });

    it.each([
      [85.8, 7.3],
      [74.2, -7.3],
    ])(
      'should round the percent half away from zero when 80 kg change to %s kg',
      (latest, percent) => {
        // Given
        const { chart, add } = newService();
        add(ALEX.id, '2026-06-20', 80);
        add(ALEX.id, '2026-06-27', latest);

        // When
        const [alex] = chart.chart(ALEX.id, '1M').users;

        // Then
        expect(alex?.stats?.changePercent).toBe(percent);
      },
    );

    it('should round the trend to two decimals and the entries and stats to one', () => {
      // Given
      const { chart, add } = newService();
      add(ALEX.id, '2026-06-30', 100.1);
      add(ALEX.id, '2026-07-01', 100.2);
      add(ALEX.id, '2026-07-02', 100.7);

      // When
      const [alex] = chart.chart(ALEX.id, '1M').users;

      // Then
      expect(alex?.trend).toEqual([
        { date: '2026-06-30', weightKg: 100.1 },
        { date: '2026-07-01', weightKg: 100.15 },
        { date: '2026-07-02', weightKg: 100.33 },
      ]);

      expect(alex?.entries).toEqual([
        { date: '2026-06-30', weightKg: 100.1, note: null, changeKg: null },
        { date: '2026-07-01', weightKg: 100.2, note: null, changeKg: 0.1 },
        { date: '2026-07-02', weightKg: 100.7, note: null, changeKg: 0.5 },
      ]);

      expect(alex?.stats).toEqual({
        latest: { date: '2026-07-02', weightKg: 100.7 },
        first: { date: '2026-06-30', weightKg: 100.1 },
        changeKg: 0.6,
        changePercent: 0.6,
        averagePerMonthKg: 9.1,
        lowest: { date: '2026-06-30', weightKg: 100.1 },
        highest: { date: '2026-07-02', weightKg: 100.7 },
      });
    });

    it('should count no days since the last entry when it is after today', () => {
      // Given
      const { chart, add, moveTo } = newService();
      add(ALEX.id, '2026-07-02', 80);
      moveTo('2026-06-30');

      // When
      const [alex] = chart.chart(ALEX.id, '1M').users;

      // Then
      expect(alex).toMatchObject({
        entries: [],
        trend: [],
        stats: null,
        lastEntryOn: '2026-07-02',
        daysSinceLastEntry: 0,
      });
    });

    it('should refuse an unknown period', () => {
      // Given
      const { chart } = newService();

      // When / Then
      expect(() => chart.chart(ALEX.id, '2W')).toThrow(
        new ChartError('invalid', 'The period is not one of 1M, 3M, 6M, 1Y, All'),
      );
    });
  });
});
