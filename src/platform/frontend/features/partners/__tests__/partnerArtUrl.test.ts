import { describe, expect, it } from 'vitest';
import { partnerArtUrl } from '../index.ts';

describe('partnerArtUrl', () => {
  it('should pad the slot to two digits', () => {
    // When / Then
    expect(partnerArtUrl(3)).toBe('/media/partners/partner-03.webp');
    expect(partnerArtUrl(12)).toBe('/media/partners/partner-12.webp');
  });

  it('should point into the partners folder', () => {
    // When / Then
    expect(partnerArtUrl(7)).toMatch(/^\/media\/partners\//);
  });
});
