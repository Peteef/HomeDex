import { afterEach, describe, expect, it, vi } from 'vitest';
import { forgetTabData } from '../tabData.ts';

describe('forgetTabData', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should remove everything from the tab storage', () => {
    // Given
    sessionStorage.setItem('homedex.fake.draft', 'unsaved form');
    sessionStorage.setItem('homedex.dev.hour', '22');

    // When
    forgetTabData();

    // Then
    expect(sessionStorage.length).toBe(0);
  });

  it('should do nothing when the tab storage is blocked', () => {
    // Given
    vi.spyOn(Storage.prototype, 'clear').mockImplementation(() => {
      throw new Error('blocked');
    });

    // When / Then
    expect(forgetTabData).not.toThrow();
  });
});
