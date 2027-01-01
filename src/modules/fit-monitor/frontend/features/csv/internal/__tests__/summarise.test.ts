import { describe, expect, it } from 'vitest';
import type { Entry } from '../../../../../shared/api.ts';
import type { RowCheck } from '../checkRow.ts';
import { summarise } from '../summarise.ts';

const OWN_ENTRIES: Entry[] = [
  { date: '2026-12-01', weightKg: 112.8, note: 'Leg day', changeKg: null },
  { date: '2026-12-02', weightKg: 112.5, note: null, changeKg: -0.3 },
];

const UNCHANGED = { date: '2026-12-01', weightKg: 112.8, note: 'Leg day' };
const REPLACED = { date: '2026-12-02', weightKg: 112.6, note: null };
const ADDED = { date: '2026-12-03', weightKg: 112.4, note: null };
const ERROR = { row: 5, reason: 'badWeight' } as const;

describe('summarise', () => {
  it('should count the rows against your entries and send only the changes', () => {
    // Given
    const checks: RowCheck[] = [
      { ok: true, value: UNCHANGED },
      { ok: true, value: REPLACED },
      { ok: true, value: ADDED },
      { ok: false, error: ERROR },
    ];

    // When
    const reading = summarise(checks, OWN_ENTRIES);

    // Then
    expect(reading).toEqual({
      rows: [REPLACED, ADDED],
      counts: { added: 1, replaced: 1, unchanged: 1 },
      errors: [ERROR],
    });
  });

  it('should replace an entry when only its note differs', () => {
    // When
    const reading = summarise([{ ok: true, value: { ...UNCHANGED, note: null } }], OWN_ENTRIES);

    // Then
    expect(reading.counts).toEqual({ added: 0, replaced: 1, unchanged: 0 });
  });

  it('should give nothing for no checks', () => {
    // When / Then
    expect(summarise([], OWN_ENTRIES)).toEqual({
      rows: [],
      counts: { added: 0, replaced: 0, unchanged: 0 },
      errors: [],
    });
  });
});
