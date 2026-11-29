import { beforeEach, describe, expect, it } from 'vitest';
import { createTestDatabase } from '../../../src/platform/backend/infrastructure/__tests__/helpers.ts';
import type { Storage } from '../../../src/platform/backend/infrastructure/storage/index.ts';
import { seededRecords } from '../seededRecords.ts';

describe('seededRecords', () => {
  let db: Storage;

  beforeEach(() => {
    db = createTestDatabase();
  });

  it('should return no ids when nothing was seeded', () => {
    // When / Then
    expect(seededRecords(db).idsOf('notes')).toEqual([]);
  });

  it('should keep the ids per module when they are saved', () => {
    // Given
    const records = seededRecords(db);

    // When
    records.replace('notes', [3, 1, 3]);
    records.replace('todo', [7]);

    // Then
    expect(records.idsOf('notes')).toEqual([1, 3]);
    expect(records.idsOf('todo')).toEqual([7]);
  });

  it("should forget a module's earlier ids when they are replaced", () => {
    // Given
    const records = seededRecords(db);
    records.replace('notes', [1, 2]);

    // When
    records.replace('notes', [5]);

    // Then
    expect(records.idsOf('notes')).toEqual([5]);
  });

  it("should forget only that module's ids when they are cleared", () => {
    // Given
    const records = seededRecords(db);
    records.replace('notes', [1, 2]);
    records.replace('todo', [7]);

    // When
    records.clear('notes');

    // Then
    expect(records.idsOf('notes')).toEqual([]);
    expect(records.idsOf('todo')).toEqual([7]);
  });

  it('should keep the ids when the database is opened again', () => {
    // Given
    seededRecords(db).replace('notes', [4]);

    // When / Then
    expect(seededRecords(db).idsOf('notes')).toEqual([4]);
  });
});
