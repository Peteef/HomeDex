import { describe, expect, it } from 'vitest';
import { readEntryFields, readNote, readWeight } from '../entryInput.ts';

describe('entry input', () => {
  describe('readWeight', () => {
    it.each([
      ['72.5', 72.5],
      ['72,5', 72.5],
      [' 300 ', 300],
      ['20', 20],
    ])('should read %j as %d kg', (text, expected) => {
      // When / Then
      expect(readWeight(text)).toEqual({ ok: true, value: expected });
    });

    it.each(['', 'heavy', '72.5.1', '-70', '72.55'])(
      'should give weightInvalid when the text is %j',
      (text) => {
        // When / Then
        expect(readWeight(text)).toEqual({ ok: false, error: 'weightInvalid' });
      },
    );

    it.each(['19.9', '300.1', '0'])('should give weightOutOfRange when the text is %j', (text) => {
      // When / Then
      expect(readWeight(text)).toEqual({ ok: false, error: 'weightOutOfRange' });
    });
  });

  describe('readNote', () => {
    it('should trim the note', () => {
      // When / Then
      expect(readNote('  After the run ')).toEqual({ ok: true, value: 'After the run' });
    });

    it('should read an empty note as no note', () => {
      // When / Then
      expect(readNote('   ')).toEqual({ ok: true, value: null });
    });

    it('should accept 200 characters after trimming', () => {
      // When / Then
      expect(readNote(` ${'a'.repeat(200)} `)).toEqual({ ok: true, value: 'a'.repeat(200) });
    });

    it('should give noteTooLong when the note has 201 characters', () => {
      // When / Then
      expect(readNote('a'.repeat(201))).toEqual({ ok: false, error: 'noteTooLong' });
    });
  });

  describe('readEntryFields', () => {
    it('should give the weight and the note when both are valid', () => {
      // When / Then
      expect(readEntryFields({ weight: '72,5', note: '' })).toEqual({
        ok: true,
        value: { weightKg: 72.5, note: null },
      });
    });

    it('should give the error of each invalid field', () => {
      // When / Then
      expect(readEntryFields({ weight: '400', note: 'a'.repeat(201) })).toEqual({
        ok: false,
        error: { weight: 'weightOutOfRange', note: 'noteTooLong' },
      });
    });

    it('should give only the errors of the invalid fields', () => {
      // When / Then
      expect(readEntryFields({ weight: 'x', note: 'Fine' })).toEqual({
        ok: false,
        error: { weight: 'weightInvalid' },
      });
    });
  });
});
