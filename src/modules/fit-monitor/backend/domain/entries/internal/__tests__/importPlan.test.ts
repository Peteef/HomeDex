import { describe, expect, it } from 'vitest';
import { planImport } from '../importPlan.ts';

const ALEX = 1;

describe('planImport', () => {
  it('should add a date you have no entry on', () => {
    // Given
    const imported = [{ accountId: ALEX, entryOn: '2026-06-03', weightTenths: 990, note: null }];

    // When
    const plan = planImport([], imported);

    // Then
    expect(plan).toEqual({
      changes: imported,
      answer: { added: 1, replaced: 0, unchanged: 0 },
    });
  });

  it('should replace an entry with another weight or note', () => {
    // Given
    const stored = [
      { id: 1, entryOn: '2026-06-01', weightTenths: 1000, note: null },
      { id: 2, entryOn: '2026-06-02', weightTenths: 995, note: 'Leg day' },
    ];

    const imported = [
      { accountId: ALEX, entryOn: '2026-06-01', weightTenths: 1001, note: null },
      { accountId: ALEX, entryOn: '2026-06-02', weightTenths: 995, note: null },
    ];

    // When
    const plan = planImport(stored, imported);

    // Then
    expect(plan).toEqual({
      changes: imported,
      answer: { added: 0, replaced: 2, unchanged: 0 },
    });
  });

  it('should leave out an entry with the same weight and note', () => {
    // Given
    const stored = [{ id: 1, entryOn: '2026-06-01', weightTenths: 1000, note: 'Leg day' }];
    const same = { accountId: ALEX, entryOn: '2026-06-01', weightTenths: 1000, note: 'Leg day' };
    const added = { accountId: ALEX, entryOn: '2026-06-02', weightTenths: 990, note: null };

    // When
    const plan = planImport(stored, [same, added]);

    // Then
    expect(plan).toEqual({
      changes: [added],
      answer: { added: 1, replaced: 0, unchanged: 1 },
    });
  });

  it('should plan nothing for no rows', () => {
    // When / Then
    expect(planImport([], [])).toEqual({
      changes: [],
      answer: { added: 0, replaced: 0, unchanged: 0 },
    });
  });
});
