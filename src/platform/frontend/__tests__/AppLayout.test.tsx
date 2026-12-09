import { act, fireEvent, render, screen } from '@testing-library/react';
import { Link, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AppLayout } from '../AppLayout.tsx';
import { fixClockAt, withProviders } from './helpers.tsx';

const MINUTE_MS = 60 * 1000;

const NOTES_DAY_SCENE = '/media/modules/notes/scene/day/background.webp';

const renderLayout = (path = '/') =>
  render(
    withProviders(
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<h1>Hi</h1>} />
          <Route path="/m/notes" element={<Link to="/m/notes/archive">Archive</Link>} />
          <Route path="/m/notes/archive" element={<Link to="/">Home</Link>} />
        </Route>
      </Routes>,
      { path },
    ),
  );

const sceneSources = () =>
  [...document.querySelectorAll('img')].map((image) => image.getAttribute('src'));

const failToLoad = (src: string) => {
  const image = document.querySelector(`img[src="${src}"]`);

  if (!image) {
    throw new Error(`The scene did not draw ${src}`);
  }

  fireEvent.error(image);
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
    expect(sceneSources()).toEqual([NOTES_DAY_SCENE]);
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
    fireEvent.click(screen.getByRole('link', { name: 'Archive' }));

    // Then
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
    expect(sceneSources()).toEqual(['/media/scene/day/background.webp']);
  });

  it('should show the normal scene when the home page opens after a module page', () => {
    // Given
    fixClockAt(10);
    renderLayout('/m/notes/archive');

    // When
    fireEvent.click(screen.getByRole('link', { name: 'Home' }));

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
});
