import { matchPath } from 'react-router';
import { describe, expect, it } from 'vitest';
import { MODULE_PAGE_PATTERN, modulePath } from '../routes.ts';

describe('routes', () => {
  describe('modulePath', () => {
    it('should put the module under /m when given its id', () => {
      // When
      const path = modulePath('notes');

      // Then
      expect(path).toBe('/m/notes');
    });
  });

  describe('MODULE_PAGE_PATTERN', () => {
    it('should match the module id when its page is open', () => {
      // When
      const match = matchPath(MODULE_PAGE_PATTERN, '/m/notes');

      // Then
      expect(match?.params.moduleId).toBe('notes');
    });

    it('should match the module id when a page inside the module is open', () => {
      // When
      const match = matchPath(MODULE_PAGE_PATTERN, '/m/notes/archive/3');

      // Then
      expect(match?.params.moduleId).toBe('notes');
    });

    it('should not match when a page outside the modules is open', () => {
      // When
      const match = matchPath(MODULE_PAGE_PATTERN, '/login');

      // Then
      expect(match).toBeNull();
    });
  });
});
