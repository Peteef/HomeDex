import { describe, expect, it } from 'vitest';
import { csvFileName } from '../csvFileName.ts';

describe('csvFileName', () => {
  it('should name the file after the module, the username and today', () => {
    // When / Then
    expect(csvFileName('Alex', '2026-12-08')).toBe('fit-monitor-Alex-2026-12-08.csv');
  });
});
