import { describe, expect, it } from 'vitest';
import { parseCsvTable } from '../parseCsvTable.ts';

describe('parseCsvTable', () => {
  it('should give the header and each record with its spreadsheet row', () => {
    // When
    const table = parseCsvTable('date,weight\r\n2026-12-01,80\r\n2026-12-02,"80,5"');

    // Then
    expect(table).toEqual({
      header: ['date', 'weight'],
      records: [
        { record: ['2026-12-01', '80'], row: 2 },
        { record: ['2026-12-02', '80,5'], row: 3 },
      ],
      brokenRows: new Set(),
    });
  });

  it('should keep a blank line as a record, so later rows keep their numbers', () => {
    // When
    const { records } = parseCsvTable('date,weight\n\n2026-12-02,80');

    // Then
    expect(records).toEqual([
      { record: [''], row: 2 },
      { record: ['2026-12-02', '80'], row: 3 },
    ]);
  });

  it('should find the separator', () => {
    // When / Then
    expect(parseCsvTable('date;weight\n2026-12-01;80,5').records).toEqual([
      { record: ['2026-12-01', '80,5'], row: 2 },
    ]);
  });

  it('should drop a byte-order mark', () => {
    // When / Then
    expect(parseCsvTable('﻿date,weight').header).toEqual(['date', 'weight']);
  });

  it('should mark the row of an unclosed quote as broken', () => {
    // When / Then
    expect(
      parseCsvTable('date,weight\n2026-12-01,80\n2026-12-02,"81\n2026-12-03,82').brokenRows,
    ).toEqual(new Set([3]));
  });

  it('should mark the row of text after a closing quote as broken', () => {
    // When / Then
    expect(parseCsvTable('date,weight\n2026-12-01,"80"kg').brokenRows).toEqual(new Set([2]));
  });

  it('should give no header and no records for an empty text', () => {
    // When / Then
    expect(parseCsvTable('')).toEqual({ header: [], records: [], brokenRows: new Set() });
  });
});
