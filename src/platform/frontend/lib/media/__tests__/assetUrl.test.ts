import { describe, expect, it } from 'vitest';
import { assetUrl } from '../index.ts';

describe('assetUrl', () => {
  it('should build the media path when given a path', () => {
    // When
    const url = assetUrl('scene/day/background.webp');

    // Then
    expect(url).toBe('/media/scene/day/background.webp');
  });
});
