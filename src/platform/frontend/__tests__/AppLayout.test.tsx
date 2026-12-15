import { act, fireEvent, render, screen } from '@testing-library/react';
import { Link, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AppLayout } from '../AppLayout.tsx';
import { fixClockAt, withProviders } from './helpers.tsx';

vi.mock('../features/modules/index.ts', () => ({
  MODULE_PAGES: [{ id: 'notes', route: '/m/notes' }],
  MODULE_TRANSLATIONS: [],
}));

const MINUTE_MS = 60 * 1000;
const PAN = 'no-hover:motion-safe:animate-pan';

const NOTES_DAY_SCENE = '/media/modules/notes/scene/day/background.webp';
const NORMAL_DAY_SCENE = '/media/scene/day/background.webp';

const renderLayout = (path = '/') =>
  render(
    withProviders(
      <Routes>
        <Route element={<AppLayout />}>
          <Route
            index
            element={
              <>
                <h1>Hi</h1>
                <Link to="/m/notes">Notes</Link>
              </>
            }
          />
          <Route path="/m/notes" element={<Link to="/m/notes/archive">Archive</Link>} />
          <Route path="/m/notes/archive" element={<Link to="/">Home</Link>} />
          <Route path="/m/unknown" element={<h1>Not found</h1>} />
        </Route>
      </Routes>,
      { path },
    ),
  );

const sceneSources = () =>
  [...document.querySelectorAll('img')].map((image) => image.getAttribute('src'));

const sceneImage = (): HTMLImageElement => {
  const images = document.querySelectorAll('img');
  const [image] = images;

  if (images.length !== 1 || !image) {
    throw new Error(`The scene drew ${String(images.length)} images instead of one`);
  }

  return image;
};

const failToLoad = (src: string) => {
  const image = sceneImage();
  expect(image).toHaveAttribute('src', src);
  fireEvent.error(image);
};

const finishLoading = (src: string) => {
  const image = sceneImage();
  expect(image).toHaveAttribute('src', src);
  fireEvent.load(image);
};

const follow = (name: string) => {
  fireEvent.click(screen.getByRole('link', { name }));
};

describe('AppLayout', () => {
  it('should show the routed page over the scene when the route matches', () => {
    // When
    renderLayout();

    // Then
    expect(screen.getByRole('heading', { name: 'Hi' })).toBeInTheDocument();
    expect(sceneSources()).toHaveLength(1);
  });

  it('should switch to the night scene and colours when night falls while the app is open', () => {
    // Given
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 1, 20, 50));
    renderLayout();
    expect(sceneSources()).toEqual(['/media/scene/day/background.webp']);

    // When
    act(() => {
      vi.advanceTimersByTime(10 * MINUTE_MS);
    });

    // Then
    expect(sceneSources()).toEqual(['/media/scene/night/background.webp']);
    expect(document.documentElement).toHaveAttribute('data-theme', 'night');
  });

  it("should show a module's own scene when a page of the module is open", () => {
    // Given
    fixClockAt(10);

    // When
    renderLayout('/m/notes/archive');

    // Then
    expect(sceneSources()).toEqual(['/media/modules/notes/scene/day/background.webp']);
  });

  it('should show the normal scene when the route names no known module', () => {
    // Given
    fixClockAt(10);

    // When
    renderLayout('/m/unknown');

    // Then
    expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument();
    expect(sceneSources()).toEqual(['/media/scene/day/background.webp']);
  });

  it("should show the normal scene when the module's scene fails to load", () => {
    // Given
    fixClockAt(10);
    renderLayout('/m/notes');

    // When
    failToLoad(NOTES_DAY_SCENE);

    // Then
    expect(sceneSources()).toEqual(['/media/scene/day/background.webp']);
  });

  it("should not ask again for the module's scene when another page of the module opens after it failed", () => {
    // Given
    fixClockAt(10);
    renderLayout('/m/notes');
    failToLoad(NOTES_DAY_SCENE);

    // When
    follow('Archive');

    // Then
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
    expect(sceneSources()).toEqual(['/media/scene/day/background.webp']);
  });

  it("should not ask again for the module's scene when the module opens again after it failed", () => {
    // Given
    fixClockAt(10);
    renderLayout('/m/notes');
    failToLoad(NOTES_DAY_SCENE);
    follow('Archive');
    follow('Home');

    // When
    follow('Notes');

    // Then
    expect(screen.getByRole('link', { name: 'Archive' })).toBeInTheDocument();
    expect(sceneSources()).toEqual(['/media/scene/day/background.webp']);
  });

  it('should show the normal scene when the home page opens after a module page', () => {
    // Given
    fixClockAt(10);
    renderLayout('/m/notes/archive');

    // When
    follow('Home');

    // Then
    expect(screen.getByRole('heading', { name: 'Hi' })).toBeInTheDocument();
    expect(sceneSources()).toEqual(['/media/scene/day/background.webp']);
  });

  it("should try the module's night scene when night falls after its day scene failed", () => {
    // Given
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 1, 20, 50));
    renderLayout('/m/notes');
    failToLoad(NOTES_DAY_SCENE);

    // When
    act(() => {
      vi.advanceTimersByTime(10 * MINUTE_MS);
    });

    // Then
    expect(sceneSources()).toEqual(['/media/modules/notes/scene/night/background.webp']);
  });

  it('should keep the normal scene when it fails to load', () => {
    // Given
    fixClockAt(10);
    renderLayout();
    const image = sceneImage();

    // When
    failToLoad(NORMAL_DAY_SCENE);

    // Then
    expect(sceneImage()).toBe(image);
    expect(sceneSources()).toEqual(['/media/scene/day/background.webp']);
  });

  it("should keep the normal scene when both the module's and the normal scene fail", () => {
    // Given
    fixClockAt(10);
    renderLayout('/m/notes');
    failToLoad(NOTES_DAY_SCENE);
    const image = sceneImage();

    // When
    failToLoad(NORMAL_DAY_SCENE);

    // Then
    expect(sceneImage()).toBe(image);
    expect(sceneSources()).toEqual(['/media/scene/day/background.webp']);
  });

  describe('pan', () => {
    it('should keep panning when another page of the same module opens', () => {
      // Given
      fixClockAt(10);
      renderLayout('/m/notes');
      finishLoading(NOTES_DAY_SCENE);
      const image = sceneImage();

      // When
      follow('Archive');

      // Then
      expect(sceneImage()).toBe(image);
      expect(image).toHaveClass(PAN);
    });

    it('should keep panning between the home page and a module whose scene failed', () => {
      // Given
      fixClockAt(10);
      renderLayout('/m/notes');
      failToLoad(NOTES_DAY_SCENE);
      finishLoading(NORMAL_DAY_SCENE);
      const image = sceneImage();
      follow('Archive');

      // When
      follow('Home');
      follow('Notes');

      // Then
      expect(sceneImage()).toBe(image);
      expect(image).toHaveClass(PAN);
    });

    it("should start a fresh scene when the home page opens after a module's scene loaded", () => {
      // Given
      fixClockAt(10);
      renderLayout('/m/notes/archive');
      finishLoading(NOTES_DAY_SCENE);
      expect(sceneImage()).toHaveClass(PAN);

      // When
      follow('Home');

      // Then
      expect(sceneImage()).toHaveAttribute('src', '/media/scene/day/background.webp');
      expect(sceneImage()).not.toHaveClass(PAN);
    });
  });
});
