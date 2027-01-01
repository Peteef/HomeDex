import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  accountsList,
  fakeApi,
  fixClockAt,
  ok,
  renderApp,
  signedIn,
  signedOut,
  status,
} from './helpers.tsx';

const GREETING = 'Good morning, Misty! What do you need today?';

const renderAt = async (path: string) => {
  fakeApi({ 'GET /api/auth/me': signedIn(), 'GET /api/tiles': ok({ tiles: [] }) });
  renderApp(path);
  await screen.findByRole('heading', { level: 1 });
};

describe('App', () => {
  beforeEach(() => {
    fixClockAt(10);
  });

  describe('routes', () => {
    it('should greet the user by name on the home screen at /', async () => {
      // When
      await renderAt('/');

      // Then
      expect(screen.getByRole('heading', { level: 1, name: GREETING })).toBeInTheDocument();
      expect(screen.getByRole('searchbox', { name: 'Find a tile' })).toBeInTheDocument();
    });

    it('should keep the home page centred', async () => {
      // When
      await renderAt('/');

      // Then
      expect(screen.getByRole('main')).toHaveClass('row-start-2');
      expect(screen.getByRole('main').parentElement).toHaveClass('grid-rows-[1fr_auto_1fr]');
    });

    it('should show the login page at /login when nobody is signed in', async () => {
      // Given
      fakeApi({ 'GET /api/auth/me': signedOut(), 'GET /api/auth/accounts': accountsList('Misty') });

      // When
      renderApp('/login');

      // Then
      expect(
        await screen.findByRole('heading', { level: 1, name: "Who's there, Trainer?" }),
      ).toBeInTheDocument();
    });

    it('should show the not-found placeholder when the path is unknown', async () => {
      // When
      await renderAt('/nowhere');

      // Then
      expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    });

    it('should draw the day scene behind every screen by day', async () => {
      // When
      await renderAt('/login');

      // Then
      expect(
        document.querySelector('img[src="/media/scene/day/background.webp"]'),
      ).toBeInTheDocument();

      expect(document.documentElement).toHaveAttribute('data-theme', 'day');
    });

    it('should draw the night scene and use the night colours by night', async () => {
      // Given
      fixClockAt(22);

      // When
      await renderAt('/login');

      // Then
      expect(
        document.querySelector('img[src="/media/scene/night/background.webp"]'),
      ).toBeInTheDocument();

      expect(document.documentElement).toHaveAttribute('data-theme', 'night');
    });

    it('should go home when the link on a placeholder is followed', async () => {
      // Given
      await renderAt('/nowhere');

      // When
      fireEvent.click(screen.getByRole('link', { name: 'Back to the Dex' }));

      // Then
      expect(screen.getByRole('heading', { level: 1, name: GREETING })).toBeInTheDocument();
    });
  });

  describe('route guard', () => {
    it('should send a visitor to the login page when nobody is signed in', async () => {
      // Given
      fakeApi({ 'GET /api/auth/me': signedOut(), 'GET /api/auth/accounts': accountsList('Misty') });

      // When
      renderApp('/');

      // Then
      expect(
        await screen.findByRole('heading', { level: 1, name: "Who's there, Trainer?" }),
      ).toBeInTheDocument();
    });

    it('should guard module screens and unknown paths too', async () => {
      // Given
      fakeApi({ 'GET /api/auth/me': signedOut(), 'GET /api/auth/accounts': accountsList('Misty') });

      // When
      renderApp('/nowhere');

      // Then
      expect(
        await screen.findByRole('heading', { level: 1, name: "Who's there, Trainer?" }),
      ).toBeInTheDocument();
    });

    it('should show only a loading status while the session is checked', () => {
      // Given
      fakeApi({ 'GET /api/auth/me': () => new Promise(() => undefined) });

      // When
      renderApp('/');

      // Then
      expect(screen.getByRole('status')).toHaveTextContent('Loading…');
      expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    });

    it('should offer a retry when the server cannot be reached', async () => {
      // Given
      let reachable = false;
      fakeApi({ 'GET /api/auth/me': () => (reachable ? signedIn() : status(503)) });
      renderApp('/');
      const retry = await screen.findByRole('button', { name: 'Try again' });
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent("Can't reach HomeDex");

      // When
      reachable = true;
      fireEvent.click(retry);

      // Then
      expect(await screen.findByRole('heading', { level: 1, name: GREETING })).toBeInTheDocument();
    });
  });

  describe('sign out', () => {
    it('should sign out and show the login page when Sign out is pressed in the profile popup', async () => {
      // Given
      const api = fakeApi({
        'GET /api/auth/me': signedIn(),
        'POST /api/auth/logout': { status: 204 },
        'GET /api/auth/accounts': accountsList('Misty'),
      });

      renderApp('/');
      fireEvent.click(await screen.findByRole('button', { name: 'Your account' }));

      // When
      fireEvent.click(screen.getByRole('button', { name: 'Sign out', hidden: true }));

      // Then
      expect(
        await screen.findByRole('heading', { level: 1, name: "Who's there, Trainer?" }),
      ).toBeInTheDocument();

      expect(api.callsTo('POST /api/auth/logout')).toHaveLength(1);
    });
  });

  describe('import aliases', () => {
    it('should resolve #platform/frontend through package.json imports', async () => {
      // When
      const api = await import('#platform/frontend');

      // Then
      expect(Object.keys(api).sort()).toEqual([
        'ApiError',
        'AssetImage',
        'Button',
        'Dialog',
        'ICON_NAMES',
        'Icon',
        'IconButton',
        'LoadFailed',
        'LoadingStatus',
        'ModulePage',
        'ModuleTabs',
        'Panel',
        'TextInput',
        'UndoNotice',
        'assetUrl',
        'del',
        'getJson',
        'moduleArtUrl',
        'partnerArtUrl',
        'post',
        'postForJson',
        'put',
        'textHook',
        'useCurrentUser',
        'useLiveQuery',
        'useNotice',
      ]);
    });
  });
});
