import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import {
  fakeApi,
  fixClockAt,
  ok,
  renderApp,
  signedIn,
  status,
} from '../../../__tests__/helpers.tsx';
import type { ApiCall, FakeResponse } from '../../../__tests__/helpers.tsx';
import { linkTile, moduleTile } from '../../../__tests__/tiles.ts';
import type { Tile } from '../../../features/tiles/index.ts';

const FINANCES = linkTile(
  {
    en: { title: 'Finances', description: 'Monthly budget' },
    pl: { title: 'Finanse', description: 'Budżet miesięczny' },
  },
  { id: 1, url: 'https://docs.example.com/finances' },
);

const WEIGHT = linkTile(
  { en: { title: 'Weight log', description: null } },
  { id: 2, url: 'https://docs.example.com/weight' },
);

const SHOPPING = linkTile(
  {
    en: { title: 'Shopping', description: null },
    pl: { title: 'Zakupy', description: 'Lista zakupów' },
  },
  { id: 3, url: 'https://docs.example.com/shopping' },
);

const openHome = async (tiles: Tile[] | FakeResponse = [FINANCES, WEIGHT, SHOPPING]) => {
  const api = fakeApi({
    'GET /api/auth/me': signedIn(),
    'GET /api/tiles': Array.isArray(tiles) ? ok({ tiles }) : tiles,
    'GET /api/partner': ok({ slot: null }),
    'GET /api/partners': ok({ slots: [] }),
  });

  renderApp('/');
  await screen.findByRole('heading', { level: 1 });
  return api;
};

const PIN_LABEL = /^(Pin |Przypnij: )/;

const tileTitles = () =>
  screen
    .queryAllByRole('article')
    .map((article) =>
      within(article)
        .getByRole('button', { name: PIN_LABEL })
        .getAttribute('aria-label')
        ?.replace(PIN_LABEL, ''),
    );

const DEX_NUMBER = /^(No\.|Nr) \d{3}$/;

const dexNumbers = () => screen.queryAllByText(DEX_NUMBER).map((number) => number.textContent);

const search = () => screen.getByRole('searchbox', { name: 'Find a tile' });

const typeQuery = (query: string) => {
  fireEvent.change(search(), { target: { value: query } });
};

const fakeFinePointer = () => {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(pointer: fine)' }));
};

describe('HomePage', () => {
  it.each([
    [8, 'Good morning, Misty! What do you need today?'],
    [13, 'Good afternoon, Misty! What do you need today?'],
    [20, 'Good evening, Misty! What do you need tonight?'],
    [2, 'Still up, Misty? What do you need?'],
  ])('should greet the user for the part of the day at %i:00', async (hour, greeting) => {
    // Given
    fixClockAt(hour);

    // When
    await openHome();

    // Then
    expect(screen.getByRole('heading', { level: 1, name: greeting })).toBeInTheDocument();
  });

  it('should greet the user in the current language', async () => {
    // Given
    fixClockAt(19);
    await openHome();

    // When
    await act(() => i18next.changeLanguage('pl'));

    // Then
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Dobry wieczór, Misty! Czego dziś potrzebujesz?',
      }),
    ).toBeInTheDocument();
  });

  it('should show the tiles pinned first, then by title', async () => {
    // When
    await openHome([FINANCES, { ...WEIGHT, pinned: true }, SHOPPING]);

    // Then
    await waitFor(() => {
      expect(tileTitles()).toEqual(['Weight log', 'Finances', 'Shopping']);
    });
  });

  it('should show the text and order of the current language', async () => {
    // Given
    await openHome();
    await screen.findByText('Finances');

    // When
    await act(() => i18next.changeLanguage('pl'));

    // Then
    expect(tileTitles()).toEqual(['Finanse', 'Weight log', 'Zakupy']);
  });

  it('should number the tiles in the order they are shown', async () => {
    // When
    await openHome([FINANCES, { ...WEIGHT, pinned: true }, SHOPPING]);

    // Then
    await waitFor(() => {
      expect(dexNumbers()).toEqual(['No. 001', 'No. 002', 'No. 003']);
    });
  });

  it('should keep the numbers in order when the language changes the order', async () => {
    // Given
    await openHome();
    await act(() => i18next.changeLanguage('pl'));
    await screen.findByText('Finanse');

    // When
    await act(() => i18next.changeLanguage('en'));

    // Then
    expect(tileTitles()).toEqual(['Finances', 'Shopping', 'Weight log']);
    expect(dexNumbers()).toEqual(['No. 001', 'No. 002', 'No. 003']);
  });

  it('should move a tile to the front when it is pinned', async () => {
    // Given
    let pinned = false;

    fakeApi({
      'GET /api/auth/me': signedIn(),
      'GET /api/tiles': () => ok({ tiles: [FINANCES, WEIGHT, { ...SHOPPING, pinned }] }),
      'PUT /api/tiles/3/pin': () => {
        pinned = true;
        return { status: 204 };
      },
    });

    renderApp('/');
    await screen.findByText('Shopping');

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Pin Shopping' }));

    // Then
    await waitFor(() => {
      expect(tileTitles()).toEqual(['Shopping', 'Finances', 'Weight log']);
    });

    expect(screen.getByRole('button', { name: 'Pin Shopping' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('should link a link tile to its URL in a new tab and a module tile to its page', async () => {
    // When
    await openHome([FINANCES, moduleTile('clock', { id: 9 })]);

    // Then
    const finances = await screen.findByRole('link', { name: /Finances/ });
    expect(finances).toHaveAttribute('href', 'https://docs.example.com/finances');
    expect(finances).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('link', { name: /clock/ })).toHaveAttribute('href', '/m/clock');
  });

  it('should show the badge of a module tile that has one', async () => {
    // When
    await openHome([
      FINANCES,
      moduleTile('clock', { id: 9, countOnBadge: 4 }),
      moduleTile('notes', { id: 10 }),
    ]);

    // Then
    expect(await screen.findByRole('link', { name: /clock, 4 waiting/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /notes/ })).not.toHaveAccessibleName(/waiting/);
    expect(screen.getByRole('link', { name: /Finances/ })).not.toHaveAccessibleName(/waiting/);
  });

  it('should show only the matching tiles, best match first, while searching', async () => {
    // Given
    await openHome();
    await screen.findByText('Finances');

    // When
    typeQuery('budget');

    // Then
    expect(screen.getByRole('heading', { level: 2, name: 'Results' })).toBeInTheDocument();
    expect(tileTitles()).toEqual(['Finances']);
  });

  it('should keep the number of each tile from the full list while searching', async () => {
    // Given
    await openHome();
    await screen.findByText('Finances');

    // When
    typeQuery('s');

    // Then
    expect(tileTitles()).toEqual(['Shopping', 'Finances']);
    expect(dexNumbers()).toEqual(['No. 002', 'No. 001']);
  });

  it('should search the text shown in Polish, ignoring diacritics', async () => {
    // Given
    await i18next.changeLanguage('pl');
    await openHome();
    await screen.findByText('Zakupy');

    // When
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zakupow' } });

    // Then
    expect(tileTitles()).toEqual(['Zakupy']);
  });

  it('should say so when no tile matches the query', async () => {
    // Given
    await openHome();
    await screen.findByText('Finances');

    // When
    typeQuery('pokeball');

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('No tiles match “pokeball”.');
  });

  it('should open the best link match in a new tab when Enter is pressed', async () => {
    // Given
    const open = vi.fn();
    vi.stubGlobal('open', open);
    await openHome();
    await screen.findByText('Finances');
    typeQuery('weig');

    // When
    fireEvent.keyDown(search(), { key: 'Enter' });

    // Then
    expect(open).toHaveBeenCalledWith(
      'https://docs.example.com/weight',
      '_blank',
      'noopener,noreferrer',
    );
  });

  it('should go to the module page when Enter is pressed on a module match', async () => {
    // Given
    await openHome([FINANCES, moduleTile('clock', { id: 9 })]);
    await screen.findByText('Finances');
    typeQuery('clo');

    // When
    fireEvent.keyDown(search(), { key: 'Enter' });

    // Then
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument();
  });

  it('should open nothing when Enter is pressed with an empty query', async () => {
    // Given
    const open = vi.fn();
    vi.stubGlobal('open', open);
    await openHome();
    await screen.findByText('Finances');

    // When
    fireEvent.keyDown(search(), { key: 'Enter' });

    // Then
    expect(open).not.toHaveBeenCalled();
  });

  it('should clear the search when Escape is pressed', async () => {
    // Given
    await openHome();
    await screen.findByText('Finances');
    typeQuery('weight');

    // When
    fireEvent.keyDown(search(), { key: 'Escape' });

    // Then
    expect(search()).toHaveValue('');
    expect(tileTitles()).toHaveLength(3);
  });

  it('should focus the search on a device with a fine pointer', async () => {
    // Given
    fakeFinePointer();

    // When
    await openHome();

    // Then
    expect(search()).toHaveFocus();
  });

  it('should not focus the search on a touch device', async () => {
    // When
    await openHome();

    // Then
    expect(search()).not.toHaveFocus();
  });

  it('should say the Dex is empty when there are no tiles', async () => {
    // When
    await openHome([]);

    // Then
    expect(await screen.findByText('Your Dex is empty.')).toBeInTheDocument();
  });

  it('should offer to try again when the tiles cannot be loaded', async () => {
    // Given
    const api = await openHome(status(400));
    const tryAgain = await screen.findByRole('button', { name: 'Try again' });
    expect(screen.getByRole('alert')).toHaveTextContent("Can't load the tiles.");

    // When
    fireEvent.click(tryAgain);

    // Then
    await waitFor(() => {
      expect(api.callsTo('GET /api/tiles')).toHaveLength(2);
    });
  });

  it('should add a tile through the add dialog and show it in the Dex', async () => {
    // Given
    const recipes = linkTile(
      { en: { title: 'Recipes', description: null } },
      { id: 4, url: 'https://docs.example.com/recipes', scope: 'personal' },
    );

    const stored = [FINANCES];

    const saveRecipes = (): FakeResponse => {
      stored.push(recipes);
      return {
        status: 201,
        body: { tile: recipes },
      };
    };

    const api = fakeApi({
      'GET /api/auth/me': signedIn(),
      'GET /api/tiles': () => ok({ tiles: stored }),
      'POST /api/tiles': saveRecipes,
    });

    renderApp('/');
    fireEvent.click(await screen.findByRole('button', { name: 'Add tile' }));
    const dialog = screen.getByRole('dialog', { name: 'Add tile' });

    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Title' }), {
      target: { value: 'Recipes' },
    });

    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Address' }), {
      target: { value: 'https://docs.example.com/recipes' },
    });

    // When
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));

    // Then
    await waitFor(() => {
      expect(tileTitles()).toEqual(['Finances', 'Recipes']);
    });

    expect(dialog).not.toHaveAttribute('open');

    expect(api.callsTo('POST /api/tiles')[0]?.body).toEqual({
      texts: { en: { title: 'Recipes', description: null } },
      url: 'https://docs.example.com/recipes',
      icon: 'link',
      scope: 'personal',
    });
  });

  it('should open the edit dialog with the tile from its edit button', async () => {
    // Given
    await openHome();

    // When
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Finances' }));

    // Then
    const dialog = screen.getByRole('dialog', { name: 'Edit tile' });
    expect(within(dialog).getByRole('group', { name: '🇬🇧 EN' })).toBeInTheDocument();
    expect(within(dialog).getByRole('group', { name: '🇵🇱 PL' })).toBeInTheDocument();

    expect(within(dialog).getByRole('textbox', { name: 'Address' })).toHaveValue(
      'https://docs.example.com/finances',
    );
  });

  it('should offer no edit button on a tile the user cannot change', async () => {
    // When
    await openHome([{ ...FINANCES, editable: false }]);

    // Then
    await screen.findByText('Finances');
    expect(screen.queryByRole('button', { name: 'Edit Finances' })).not.toBeInTheDocument();
  });

  describe('profile', () => {
    const openHomeWithPartner = async (
      slot: number | null,
      routes: Parameters<typeof fakeApi>[0] = {},
    ) => {
      let current = slot;

      const savePartner = ({ body }: ApiCall): FakeResponse => {
        current = (body as { slot: number | null }).slot;
        return status(204);
      };

      const api = fakeApi({
        'GET /api/auth/me': signedIn(),
        'GET /api/tiles': ok({ tiles: [FINANCES] }),
        'GET /api/partner': () => ok({ slot: current }),
        'GET /api/partners': ok({ slots: [1, 2] }),
        'PUT /api/partner': savePartner,
        ...routes,
      });

      renderApp('/');
      await screen.findByRole('heading', { level: 1 });
      return api;
    };

    const profileButton = () => screen.getByRole('button', { name: 'Your account' });

    const openPicker = () => {
      fireEvent.click(screen.getByRole('button', { name: 'Choose your partner', hidden: true }));
      return screen.getByRole('dialog', { name: 'Choose your partner' });
    };

    const spriteOn = (element: HTMLElement) => element.querySelector('img')?.getAttribute('src');

    it('should show the profile button instead of Sign out', async () => {
      // When
      await openHomeWithPartner(null);

      // Then
      expect(profileButton()).toHaveTextContent('M');
      expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Sign out', hidden: true })).toBeInTheDocument();
    });

    it('should show your partner on the profile button', async () => {
      // When
      await openHomeWithPartner(2);

      // Then
      await waitFor(() => {
        expect(spriteOn(profileButton())).toBe('/media/partners/partner-02.webp');
      });
    });

    it('should choose a partner in the picker and show it on the profile button', async () => {
      // Given
      const api = await openHomeWithPartner(null);
      fireEvent.click(screen.getByRole('button', { name: 'Choose your partner', hidden: true }));
      const picker = screen.getByRole('dialog', { name: 'Choose your partner' });

      // When
      fireEvent.click(await within(picker).findByRole('button', { name: 'Partner 2' }));

      // Then
      await waitFor(() => {
        expect(spriteOn(profileButton())).toBe('/media/partners/partner-02.webp');
      });

      expect(picker).not.toHaveAttribute('open');
      expect(api.callsTo('PUT /api/partner').map(({ body }) => body)).toEqual([{ slot: 2 }]);
    });

    it('should show your initial when your partner cannot be read', async () => {
      // Given
      await openHomeWithPartner(2, { 'GET /api/partner': status(500) });

      // When
      const picker = openPicker();

      // Then
      expect(await within(picker).findByRole('alert')).toHaveTextContent(
        "Can't load the partners.",
      );

      expect(profileButton()).toHaveTextContent('M');
      expect(spriteOn(profileButton())).toBeUndefined();
    });

    it('should mark your partner in the picker when you have one', async () => {
      // Given
      await openHomeWithPartner(2);

      await waitFor(() => {
        expect(spriteOn(profileButton())).toBe('/media/partners/partner-02.webp');
      });

      // When
      const picker = openPicker();

      // Then
      expect(await within(picker).findByRole('button', { name: 'Partner 2' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );

      expect(within(picker).getByRole('button', { name: 'No partner' })).toHaveAttribute(
        'aria-pressed',
        'false',
      );
    });

    it('should offer a retry and list the partners when the list failed to load', async () => {
      // Given
      let reachable = false;

      await openHomeWithPartner(null, {
        'GET /api/partners': () => (reachable ? ok({ slots: [1, 2] }) : status(500)),
      });

      const picker = openPicker();
      const retry = await within(picker).findByRole('button', { name: 'Try again' });
      reachable = true;

      // When
      fireEvent.click(retry);

      // Then
      expect(await within(picker).findByRole('button', { name: 'Partner 1' })).toBeInTheDocument();
      expect(within(picker).queryByRole('alert')).not.toBeInTheDocument();
    });

    it('should keep the picker open and say so when the save fails', async () => {
      // Given
      await openHomeWithPartner(null, { 'PUT /api/partner': status(500) });
      const picker = openPicker();

      // When
      fireEvent.click(await within(picker).findByRole('button', { name: 'Partner 1' }));

      // Then
      expect(await within(picker).findByRole('alert')).toHaveTextContent(
        "Couldn't save your partner. Try again.",
      );

      expect(picker).toHaveAttribute('open');
    });

    it('should say so in the popup when signing out fails', async () => {
      // Given
      await openHomeWithPartner(null, { 'POST /api/auth/logout': status(500) });

      // When
      fireEvent.click(screen.getByRole('button', { name: 'Sign out', hidden: true }));

      // Then
      expect(await screen.findByRole('alert', { hidden: true })).toHaveTextContent(
        "Couldn't sign out. Try again.",
      );

      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });

    it('should drop the sign-out failure when the popup opens again', async () => {
      // Given
      await openHomeWithPartner(null, { 'POST /api/auth/logout': status(500) });
      fireEvent.click(screen.getByRole('button', { name: 'Sign out', hidden: true }));
      await screen.findByRole('alert', { hidden: true });
      const popup = document.querySelector('[popover]');

      if (popup === null) {
        throw new Error('The profile popup did not render');
      }

      // When
      fireEvent(
        popup,
        Object.assign(new Event('toggle'), { oldState: 'closed', newState: 'open' }),
      );

      // Then
      await waitFor(() => {
        expect(screen.queryByRole('alert', { hidden: true })).not.toBeInTheDocument();
      });
    });
  });
});
