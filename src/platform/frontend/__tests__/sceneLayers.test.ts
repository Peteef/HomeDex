import { describe, expect, it } from 'vitest';
import { isModuleScene, SCENE_LAYERS, sceneLayersFor } from '../sceneLayers.ts';

describe('sceneLayers', () => {
  describe('SCENE_LAYERS', () => {
    it('should draw the day background first by day', () => {
      // When / Then
      expect(SCENE_LAYERS.day[0]?.src).toBe('/media/scene/day/background.webp');
    });

    it('should draw the night background first by night', () => {
      // When / Then
      expect(SCENE_LAYERS.night[0]?.src).toBe('/media/scene/night/background.webp');
    });

    it('should load every layer from the media location', () => {
      // When
      const layers = [...SCENE_LAYERS.day, ...SCENE_LAYERS.night];

      // Then
      expect(layers.every((layer) => layer.src.startsWith('/media/'))).toBe(true);
    });
  });

  describe('sceneLayersFor', () => {
    it("should use the module's scene when a module page is open", () => {
      // When
      const layers = sceneLayersFor('day', new Set(), 'notes');

      // Then
      expect(layers).toEqual([{ src: '/media/modules/notes/scene/day/background.webp' }]);
    });

    it('should use the normal scene when no module page is open', () => {
      // When
      const layers = sceneLayersFor('night', new Set());

      // Then
      expect(layers).toEqual([{ src: '/media/scene/night/background.webp' }]);
    });

    it("should use the normal scene when the module's scene failed for this theme", () => {
      // Given
      const failed = new Set(['/media/modules/notes/scene/day/background.webp']);

      // When
      const layers = sceneLayersFor('day', failed, 'notes');

      // Then
      expect(layers).toEqual([{ src: '/media/scene/day/background.webp' }]);
    });

    it("should try the module's night scene when the theme turns to night after the day scene failed", () => {
      // Given
      const failed = new Set(['/media/modules/notes/scene/day/background.webp']);

      // When
      const layers = sceneLayersFor('night', failed, 'notes');

      // Then
      expect(layers).toEqual([{ src: '/media/modules/notes/scene/night/background.webp' }]);
    });

    it("should use another module's scene when only the first module's scene failed", () => {
      // Given
      const failed = new Set(['/media/modules/notes/scene/day/background.webp']);

      // When
      const layers = sceneLayersFor('day', failed, 'recipes');

      // Then
      expect(layers).toEqual([{ src: '/media/modules/recipes/scene/day/background.webp' }]);
    });
  });

  describe('isModuleScene', () => {
    it("should say yes when given a module's scene", () => {
      // When / Then
      expect(isModuleScene('/media/modules/notes/scene/night/background.webp')).toBe(true);
    });

    it('should say no when given a layer of the normal scene', () => {
      // When / Then
      expect(isModuleScene('/media/scene/day/background.webp')).toBe(false);
    });
  });
});
