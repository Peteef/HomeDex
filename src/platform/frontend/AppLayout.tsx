import { useLayoutEffect, useState } from 'react';
import { Outlet, useMatch } from 'react-router';
import { Scene } from './components/scene/Scene.tsx';
import type { SceneLayer } from './components/scene/Scene.tsx';
import { useTimeOfDay } from './features/time-of-day/index.ts';
import { applyTheme } from './lib/theme/index.ts';
import { MODULE_PAGE_PATTERN } from './routes.ts';
import { sceneLayersFor } from './sceneLayers.ts';

export const AppLayout = () => {
  const { theme } = useTimeOfDay();
  const moduleId = useMatch(MODULE_PAGE_PATTERN)?.params.moduleId;

  // Kept until the page reloads, so moving around a module without its own scene asks for the
  // missing file only once per theme.
  const [failedSources, setFailedSources] = useState<ReadonlySet<string>>(new Set());

  const layers = sceneLayersFor(theme, failedSources, moduleId);

  const rememberFailure = (layer: SceneLayer) => {
    setFailedSources((sources) => new Set([...sources, layer.src]));
  };

  // A layout effect runs before the browser paints, so a night visit never flashes the day theme.
  useLayoutEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // The key gives each scene a fresh Scene, so its pan waits for its own layers to load.
  return (
    <>
      <Scene
        key={layers.map((layer) => layer.src).join()}
        layers={layers}
        onLayerError={rememberFailure}
      />
      <Outlet />
    </>
  );
};
