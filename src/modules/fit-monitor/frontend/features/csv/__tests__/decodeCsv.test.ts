import { describe, expect, it } from 'vitest';
import { decodeCsv } from '../decodeCsv.ts';

const bytesOf = (...parts: (string | number[])[]): ArrayBuffer =>
  new Uint8Array(
    parts.flatMap((part) =>
      typeof part === 'string' ? [...new TextEncoder().encode(part)] : part,
    ),
  ).buffer;

describe('decodeCsv', () => {
  it('should read UTF-8', () => {
    // When / Then
    expect(decodeCsv(bytesOf('date,weight,note\n2026-12-01,80,Śląsk, łąka'))).toBe(
      'date,weight,note\n2026-12-01,80,Śląsk, łąka',
    );
  });

  it('should drop the UTF-8 byte-order mark', () => {
    // When / Then
    expect(decodeCsv(bytesOf([0xef, 0xbb, 0xbf], 'date,weight'))).toBe('date,weight');
  });

  it('should read Windows-1250 when the file is not UTF-8', () => {
    // Given
    const slaLakaInWindows1250 = [0x9c, 0x6c, 0xb9, 0x20, 0xb3, 0xb9, 0x6b, 0x61];
    const bytes = bytesOf('date,weight,note\n2026-12-01,80,', slaLakaInWindows1250);

    // When / Then
    expect(decodeCsv(bytes)).toBe('date,weight,note\n2026-12-01,80,ślą łąka');
  });
});
