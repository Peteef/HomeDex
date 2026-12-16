import { describe, expect, it } from 'vitest';
import type { Entry } from '../../../../shared/api.ts';
import { readEntriesCsv } from '../readEntriesCsv.ts';
import type { EntriesCsvReading } from '../types.ts';

const TODAY = '2026-12-08';
const NO_ENTRIES = { today: TODAY, ownEntries: [] };

const ENTRY: Entry = { date: '2026-12-01', weightKg: 112.8, note: 'Leg day', changeKg: null };

const NO_COUNTS = { added: 0, replaced: 0, unchanged: 0 };

const readValue = (
  text: string,
  options: Parameters<typeof readEntriesCsv>[1] = NO_ENTRIES,
): EntriesCsvReading => {
  const reading = readEntriesCsv(text, options);

  if (!reading.ok) {
    throw new Error(`The file was refused: ${reading.error}`);
  }

  return reading.value;
};

const errorsOf = (text: string) => readValue(text).errors;

const rowsOfDays = (count: number): string[] =>
  Array.from({ length: count }, () => '2026-12-01,80');

describe('readEntriesCsv', () => {
  it("should read the export's own layout", () => {
    // Given
    const text = 'date,weight,note\r\n2026-12-01,112.8,Leg day\r\n2026-12-08,112.4,\r\n';

    // When
    const reading = readValue(text);

    // Then
    expect(reading).toEqual({
      rows: [
        { date: '2026-12-01', weightKg: 112.8, note: 'Leg day' },
        { date: '2026-12-08', weightKg: 112.4, note: null },
      ],
      counts: { added: 2, replaced: 0, unchanged: 0 },
      errors: [],
    });
  });

  it('should accept a comma decimal in quotes', () => {
    // Given
    const text = 'date,weight\n2026-12-01,"127,7"';

    // When
    const reading = readValue(text);

    // Then
    expect(reading.rows).toEqual([{ date: '2026-12-01', weightKg: 127.7, note: null }]);
  });

  it('should read a file separated by semicolons', () => {
    // Given
    const text = 'date;weight;note\n2026-12-01;127,7;Leg day';

    // When
    const reading = readValue(text);

    // Then
    expect(reading.rows).toEqual([{ date: '2026-12-01', weightKg: 127.7, note: 'Leg day' }]);
  });

  it('should read a quoted note with a comma, a quote and a line break', () => {
    // Given
    const text = 'date,weight,note\n2026-12-01,80,"Run, then ""rest""\nat home"';

    // When
    const reading = readValue(text);

    // Then
    expect(reading.rows).toEqual([
      { date: '2026-12-01', weightKg: 80, note: 'Run, then "rest"\nat home' },
    ]);
  });

  it('should ignore other columns', () => {
    // Given
    const text = 'date,calories,weight,steps\n2026-12-01,2100,80.5,9000';

    // When
    const reading = readValue(text);

    // Then
    expect(reading.rows).toEqual([{ date: '2026-12-01', weightKg: 80.5, note: null }]);
  });

  it('should find columns in any case and order', () => {
    // Given
    const text = ' Note ,WEIGHT,Date\nMorning,80.5,2026-12-01';

    // When
    const reading = readValue(text);

    // Then
    expect(reading.rows).toEqual([{ date: '2026-12-01', weightKg: 80.5, note: 'Morning' }]);
  });

  it('should ignore a byte-order mark', () => {
    // Given
    const text = '\uFEFFdate,weight\n2026-12-01,80.5';

    // When
    const reading = readValue(text);

    // Then
    expect(reading.rows).toEqual([{ date: '2026-12-01', weightKg: 80.5, note: null }]);
  });

  it('should skip blank rows without an error', () => {
    // Given
    const text = 'date,weight\n2026-12-01,80.5\n,\n\n2026-12-02,80.1\n';

    // When
    const reading = readValue(text);

    // Then
    expect(reading.counts).toEqual({ added: 2, replaced: 0, unchanged: 0 });
    expect(reading.errors).toEqual([]);
  });

  it('should give missingColumn when weight is missing', () => {
    // When
    const reading = readValue('date,note\n2026-12-01,Leg day');

    // Then
    expect(reading).toEqual({
      rows: [],
      counts: NO_COUNTS,
      errors: [{ row: 1, reason: 'missingColumn' }],
    });
  });

  it('should give missingColumn when date is missing', () => {
    // When / Then
    expect(errorsOf('weight\n80.5')).toEqual([{ row: 1, reason: 'missingColumn' }]);
  });

  it.each(['2026-02-30', '1.12.2026', ''])(
    'should give badDate on its row when the date is %j',
    (date) => {
      // When / Then
      expect(errorsOf(`date,weight\n2026-12-01,80\n${date},80`)).toEqual([
        { row: 3, reason: 'badDate' },
      ]);
    },
  );

  it('should give futureDate on its row when the date is after today', () => {
    // When / Then
    expect(errorsOf('date,weight\n2026-12-08,80\n2026-12-09,80')).toEqual([
      { row: 3, reason: 'futureDate' },
    ]);
  });

  it.each(['heavy', '', '80.55'])(
    'should give badWeight on its row when the weight is %j',
    (weight) => {
      // When / Then
      expect(errorsOf(`date,weight\n2026-12-01,"${weight}"`)).toEqual([
        { row: 2, reason: 'badWeight' },
      ]);
    },
  );

  it.each(['19.9', '300.1', '1270'])(
    'should give outOfRange on its row when the weight is %s',
    (weight) => {
      // When / Then
      expect(errorsOf(`date,weight\n2026-12-01,${weight}`)).toEqual([
        { row: 2, reason: 'outOfRange' },
      ]);
    },
  );

  it('should give noteTooLong on its row when the note has 201 characters', () => {
    // When / Then
    expect(errorsOf(`date,weight,note\n2026-12-01,80,${'a'.repeat(201)}`)).toEqual([
      { row: 2, reason: 'noteTooLong' },
    ]);
  });

  it('should give repeatedDate on the second row with the date', () => {
    // When / Then
    expect(errorsOf('date,weight\n2026-12-01,80\n2026-12-02,80\n2026-12-01,81')).toEqual([
      { row: 4, reason: 'repeatedDate' },
    ]);
  });

  it('should count new, replaced and unchanged rows against your entries', () => {
    // Given
    const ownEntries: Entry[] = [
      ENTRY,
      { date: '2026-12-02', weightKg: 112.5, note: null, changeKg: -0.3 },
    ];

    const text = [
      'date,weight,note',
      '2026-12-01,"112,8", Leg day ',
      '2026-12-02,112.6,',
      '2026-12-03,112.4,',
      '2026-12-04,heavy,',
    ].join('\n');

    // When
    const reading = readValue(text, { today: TODAY, ownEntries });

    // Then
    expect(reading.counts).toEqual({ added: 1, replaced: 1, unchanged: 1 });
    expect(reading.errors).toEqual([{ row: 5, reason: 'badWeight' }]);
  });

  it('should send only new and replaced rows', () => {
    // Given
    const text = 'date,weight,note\n2026-12-01,112.8,Leg day\n2026-12-02,112.6,\n2026-12-03,112.4,';

    // When
    const reading = readValue(text, { today: TODAY, ownEntries: [ENTRY] });

    // Then
    expect(reading.rows).toEqual([
      { date: '2026-12-02', weightKg: 112.6, note: null },
      { date: '2026-12-03', weightKg: 112.4, note: null },
    ]);
  });

  it('should keep spreadsheet row numbers after a blank row', () => {
    // When / Then
    expect(errorsOf('date,weight\n2026-12-01,80\n\n2026-12-02,heavy')).toEqual([
      { row: 4, reason: 'badWeight' },
    ]);
  });

  it('should skip a blank row with extra cells', () => {
    // Given
    const text = 'date,weight\n2026-12-01,80\n,,\n2026-12-02,81';

    // When
    const reading = readValue(text);

    // Then
    expect(reading.counts).toEqual({ added: 2, replaced: 0, unchanged: 0 });
    expect(reading.errors).toEqual([]);
  });

  it('should accept empty cells after the last column', () => {
    // When
    const reading = readValue('date,weight\n2026-12-01,80,,');

    // Then
    expect(reading.rows).toEqual([{ date: '2026-12-01', weightKg: 80, note: null }]);
  });

  it('should give badRow on a row with more cells than the header', () => {
    // When
    const reading = readValue('date,weight\n2026-12-01,80,5\n2026-12-02,81');

    // Then
    expect(reading.rows).toEqual([{ date: '2026-12-02', weightKg: 81, note: null }]);
    expect(reading.errors).toEqual([{ row: 2, reason: 'badRow' }]);
  });

  it('should give badRow on a row with an unclosed quote', () => {
    // When
    const reading = readValue('date,weight,note\n2026-12-01,80,"Leg day\n2026-12-02,81,');

    // Then
    expect(reading.rows).toEqual([]);
    expect(reading.errors).toEqual([{ row: 2, reason: 'badRow' }]);
  });

  it('should give badRow on a row with text after a closing quote', () => {
    // When / Then
    expect(errorsOf('date,weight\n2026-12-01,80\n2026-12-02,"81"kg')).toEqual([
      { row: 3, reason: 'badRow' },
    ]);
  });

  it('should read no rows from a file with only the header', () => {
    // When / Then
    expect(readValue('date,weight,note')).toEqual({ rows: [], counts: NO_COUNTS, errors: [] });
  });

  it('should give missingColumn for an empty file', () => {
    // When / Then
    expect(errorsOf('')).toEqual([{ row: 1, reason: 'missingColumn' }]);
  });

  it('should refuse a file with more than 5000 filled rows', () => {
    // Given
    const text = ['date,weight', ...rowsOfDays(5001)].join('\n');

    // When
    const reading = readEntriesCsv(text, NO_ENTRIES);

    // Then
    expect(reading).toEqual({ ok: false, error: 'tooManyRows' });
  });

  it('should not count blank rows toward the 5000 rows', () => {
    // Given
    const text = ['date,weight', ...rowsOfDays(5000), '', ','].join('\n');

    // When
    const reading = readEntriesCsv(text, NO_ENTRIES);

    // Then
    expect(reading.ok).toBe(true);
  });
});
