import { describe, expect, it } from 'vitest';
import { moduleArtUrl } from '../index.ts';

describe('moduleArtUrl', () => {
  it('should build the media path when given a module id and a file', () => {
    // When
    const url = moduleArtUrl('shopping-list', 'banner.webp');

    // Then
    expect(url).toBe('/media/modules/shopping-list/banner.webp');
  });
});
