import type { SceneLayer } from './components/scene/Scene.tsx';
import { moduleArtUrl } from './lib/media/index.ts';
import type { Theme } from './lib/theme/index.ts';

const SCENE_MEDIA_PATH = '/media/scene';

// Every layer must have the same size as the background, so the layers stay aligned under any
// crop or pan. Every theme's art shares one layout, so the panel sits over the same spot.
export const SCENE_LAYERS: Record<Theme, SceneLayer[]> = {
  day: [{ src: `${SCENE_MEDIA_PATH}/day/background.webp` }],
  night: [{ src: `${SCENE_MEDIA_PATH}/night/background.webp` }],
};

const moduleBackground = (moduleId: string, theme: Theme): SceneLayer => ({
  src: moduleArtUrl(moduleId, `scene/${theme}/background.webp`),
});

// A module has its own scene only when its art folder holds one, so the normal scene takes over
// from a module scene that failed to load.
export const sceneLayersFor = (
  theme: Theme,
  failedSources: ReadonlySet<string>,
  moduleId?: string,
): SceneLayer[] => {
  if (moduleId === undefined) {
    return SCENE_LAYERS[theme];
  }

  const background = moduleBackground(moduleId, theme);
  return failedSources.has(background.src) ? SCENE_LAYERS[theme] : [background];
};
