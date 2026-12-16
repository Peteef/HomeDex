import { describe, expect, it } from 'vitest';
import { checkRow, rowRules } from '../checkRow.ts';
import type { RowRules } from '../checkRow.ts';
import { parseCsvTable } from '../parseCsvTable.ts';

const TODAY = '2026-12-08';
const COLUMNS = { date: 0, weight: 1, note: 2 };

const RULES: RowRules = {
  columns: COLUMNS,
  columnCount: 3,
  today: TODAY,
  brokenRows: new Set(),
  firstRowOfDate: new Map([['2026-12-01', 2]]),
};

const check = (record: string[], rules: Partial<RowRules> = {}) =>
  checkRow({ record, row: 2 }, { ...RULES, ...rules });

describe('checkRow', () => {
  describe('checkRow', () => {
    it('should give the row to import', () => {
      // When / Then
      expect(check(['2026-12-01', ' 80,5 ', ' Leg day '])).toEqual({
        ok: true,
        value: { date: '2026-12-01', weightKg: 80.5, note: 'Leg day' },
      });
    });

    it('should accept blank cells after the last column', () => {
      // When / Then
      expect(check(['2026-12-01', '80', '', '', ' ']).ok).toBe(true);
    });

    it.each([
      ['a broken row', ['2026-12-01', '80', ''], { brokenRows: new Set([2]) }, 'badRow'],
      ['a filled extra cell', ['2026-12-01', '80', '', '5'], {}, 'badRow'],
      ['a bad date', ['1.12.2026', '80', ''], {}, 'badDate'],
      ['a date after today', ['2026-12-09', '80', ''], {}, 'futureDate'],
      ['a weight that is not a number', ['2026-12-01', 'heavy', ''], {}, 'badWeight'],
      ['a weight out of range', ['2026-12-01', '1270', ''], {}, 'outOfRange'],
      ['a note of 201 characters', ['2026-12-01', '80', 'a'.repeat(201)], {}, 'noteTooLong'],
      [
        'a date an earlier row has',
        ['2026-12-01', '80', ''],
        { firstRowOfDate: new Map([['2026-12-01', 1]]) },
        'repeatedDate',
      ],
    ])('should give its row and the reason for %s', (_, record, rules, reason) => {
      // When / Then
      expect(check(record, rules)).toEqual({ ok: false, error: { row: 2, reason } });
    });

    it('should give the first reason in the order of the checks', () => {
      // When / Then
      expect(check(['2026-12-09', 'heavy', ''])).toEqual({
        ok: false,
        error: { row: 2, reason: 'futureDate' },
      });
    });
  });

  describe('rowRules', () => {
    it('should take the rules from the table', () => {
      // Given
      const table = parseCsvTable(
        'date,weight,note\n2026-12-01,80,\n2026-12-02,81,\n2026-12-01,82,\n2026-12-03,"83',
      );

      // When
      const rules = rowRules(table, COLUMNS, TODAY);

      // Then
      expect(rules).toEqual({
        columns: COLUMNS,
        columnCount: 3,
        today: TODAY,
        brokenRows: new Set([5]),
        firstRowOfDate: new Map([
          ['2026-12-03', 5],
          ['2026-12-01', 2],
          ['2026-12-02', 3],
        ]),
      });
    });
  });
});
