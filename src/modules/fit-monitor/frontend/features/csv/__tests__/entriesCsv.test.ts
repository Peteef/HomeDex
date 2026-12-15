import { describe, expect, it } from 'vitest';
import type { Entry } from '../../../../shared/api.ts';
import { entriesCsv } from '../entriesCsv.ts';

const entry = (date: string, weightKg: number, note: string | null = null): Entry => ({
  date,
  weightKg,
  note,
  changeKg: null,
});

describe('entriesCsv', () => {
  it('should write the header and oldest first', () => {
    // Given
    const newestFirst = [entry('2026-12-08', 112.4, 'Leg day'), entry('2026-12-01', 112.8)];

    // When
    const csv = entriesCsv(newestFirst);

    // Then
    expect(csv).toBe('date,weight,note\r\n2026-12-01,112.8,\r\n2026-12-08,112.4,Leg day');
  });

  it('should quote a note with a comma or a quote', () => {
    // Given
    const entries = [entry('2026-12-02', 80, 'Say "hi"'), entry('2026-12-01', 80, 'Run, rest')];

    // When
    const csv = entriesCsv(entries);

    // Then
    expect(csv).toBe(
      'date,weight,note\r\n2026-12-01,80.0,"Run, rest"\r\n2026-12-02,80.0,"Say ""hi"""',
    );
  });

  it('should write one decimal with a point in any language', () => {
    // Given
    const entries = [entry('2026-12-01', 127.7), entry('2026-11-30', 72)];

    // When
    const csv = entriesCsv(entries);

    // Then
    expect(csv).toBe('date,weight,note\r\n2026-11-30,72.0,\r\n2026-12-01,127.7,');
  });
});
