import { fakeApi, ok, status, withProviders } from '#platform/frontend/testing';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Outlet, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import {
  ALEX,
  NEWEST,
  OLDEST,
  ROBIN,
  ROBIN_ENTRY,
  ROUTES,
  TODAY,
} from '../../../../shared/__tests__/fixtures.ts';
import type { AddWeightContext } from '../../../features/add-weight/index.ts';
import { EntriesPage } from '../EntriesPage.tsx';

const loadedRoutes = {
  [ROUTES.users]: ok({ users: [ALEX, ROBIN] }),
  [ROUTES.ownEntries]: ok({ today: TODAY, user: ALEX, entries: [NEWEST, OLDEST] }),
  [ROUTES.robinEntries]: ok({ today: TODAY, user: ROBIN, entries: [ROBIN_ENTRY] }),
};

const renderPage = (routes: Parameters<typeof fakeApi>[0] = {}) => {
  const api = fakeApi({ ...loadedRoutes, ...routes });
  const openAddWeight = vi.fn();
  const context: AddWeightContext = { openAddWeight };

  render(
    withProviders(
      <Routes>
        <Route element={<Outlet context={context} />}>
          <Route index element={<EntriesPage />} />
        </Route>
      </Routes>,
    ),
  );

  return {
    api,
    openAddWeight,
  };
};

// Both layouts are in the document; CSS shows one of them.
const table = () => screen.getByRole('table');
const phoneList = () => screen.getByRole('list');

const tableDates = () =>
  within(table())
    .getAllByRole('rowheader')
    .map((cell) => cell.textContent);

const picker = () => screen.getByRole('combobox', { name: 'Whose entries' });

const loaded = async () => {
  await waitFor(() => {
    expect(table()).toBeInTheDocument();
  });
};

describe('EntriesPage', () => {
  it('should be a region named Entries', async () => {
    // When
    renderPage();

    // Then
    expect(screen.getByRole('region', { name: 'Entries' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Entries' })).toBeInTheDocument();
    await loaded();
  });

  it('should show the loading status first', () => {
    // When
    renderPage();

    // Then
    expect(screen.getByText('Loading…')).toHaveAttribute('role', 'status');
  });

  it('should list your entries newest first', async () => {
    // When
    renderPage();

    // Then
    await loaded();
    expect(tableDates()).toEqual(['Tue, Dec 8, 2026', 'Tue, Dec 1, 2026']);

    expect(
      within(phoneList())
        .getAllByRole('button')
        .map((row) => row.textContent),
    ).toEqual(['Tue, Dec 8, 2026 112.4 kg After the run −0.4 kg', 'Tue, Dec 1, 2026 112.8 kg  —']);

    expect(picker()).toHaveValue('you');
  });

  it("should show another user's entries read-only when picked", async () => {
    // Given
    renderPage();
    await loaded();

    // When
    fireEvent.change(picker(), { target: { value: '2' } });

    // Then
    await waitFor(() => {
      expect(tableDates()).toEqual(['Sat, Dec 5, 2026']);
    });

    expect(within(table()).queryByRole('button')).not.toBeInTheDocument();
    expect(within(phoneList()).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add weight' })).not.toBeInTheDocument();
  });

  it('should show your entries again when you are picked', async () => {
    // Given
    renderPage();
    await loaded();
    fireEvent.change(picker(), { target: { value: '2' } });

    await waitFor(() => {
      expect(tableDates()).toEqual(['Sat, Dec 5, 2026']);
    });

    // When
    fireEvent.change(picker(), { target: { value: 'you' } });

    // Then
    await waitFor(() => {
      expect(tableDates()).toEqual(['Tue, Dec 8, 2026', 'Tue, Dec 1, 2026']);
    });

    expect(screen.getByRole('button', { name: 'Add weight' })).toBeInTheDocument();
  });

  it('should show your entries when the picked user is no longer shown', async () => {
    // Given
    let users = [ALEX, ROBIN];
    renderPage({ [ROUTES.users]: () => ok({ users }) });
    await loaded();
    fireEvent.change(picker(), { target: { value: '2' } });

    await waitFor(() => {
      expect(tableDates()).toEqual(['Sat, Dec 5, 2026']);
    });

    // When
    users = [ALEX];
    fireEvent.focus(window);

    // Then
    await waitFor(() => {
      expect(tableDates()).toEqual(['Tue, Dec 8, 2026', 'Tue, Dec 1, 2026']);
    });

    expect(picker()).toHaveValue('you');
  });

  it('should open the add dialog from Add weight', async () => {
    // Given
    const { openAddWeight } = renderPage();
    await loaded();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Add weight' }));

    // Then
    expect(openAddWeight).toHaveBeenCalledOnce();
  });

  it('should invite you to add your first weight when you have none', async () => {
    // Given
    const { openAddWeight } = renderPage({
      [ROUTES.ownEntries]: ok({ today: TODAY, user: ALEX, entries: [] }),
    });

    // When
    const empty = await screen.findByText('No weights yet. Add your first one.');

    fireEvent.click(
      within(empty.parentElement ?? empty).getByRole('button', { name: 'Add weight' }),
    );

    // Then
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(openAddWeight).toHaveBeenCalledOnce();
  });

  it('should say there are no entries when another user has none', async () => {
    // Given
    renderPage({ [ROUTES.robinEntries]: ok({ today: TODAY, user: ROBIN, entries: [] }) });
    await loaded();

    // When
    fireEvent.change(picker(), { target: { value: '2' } });

    // Then
    expect(await screen.findByText('No entries')).toBeInTheDocument();
  });

  it('should say so and try again when the entries fail to load', async () => {
    // Given
    let answer = status(500);
    renderPage({ [ROUTES.ownEntries]: () => answer });
    const tryAgain = await screen.findByRole('button', { name: 'Try again' });
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load the entries.");

    // When
    answer = ok({ today: TODAY, user: ALEX, entries: [NEWEST] });
    fireEvent.click(tryAgain);

    // Then
    await loaded();
    expect(tableDates()).toEqual(['Tue, Dec 8, 2026']);
  });

  it('should say so and try again when the users fail to load', async () => {
    // Given
    let answer = status(500);
    renderPage({ [ROUTES.users]: () => answer });
    const tryAgain = await screen.findByRole('button', { name: 'Try again' });
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load who else has entries.");

    // When
    answer = ok({ users: [ALEX, ROBIN] });
    fireEvent.click(tryAgain);

    // Then
    expect(await screen.findByRole('combobox', { name: 'Whose entries' })).toBeInTheDocument();
  });

  it('should save a weight changed in the table', async () => {
    // Given
    const { api } = renderPage({ [ROUTES.putNewest]: { status: 204 } });
    await loaded();
    fireEvent.click(screen.getByRole('button', { name: 'Weight on Tue, Dec 8, 2026: 112.4 kg' }));
    const input = screen.getByRole('textbox', { name: 'Weight on Tue, Dec 8, 2026' });

    // When
    fireEvent.change(input, { target: { value: '112' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    // Then
    await waitFor(() => {
      expect(api.callsTo(ROUTES.putNewest)[0]?.body).toEqual({
        weightKg: 112,
        note: 'After the run',
      });
    });
  });

  it('should edit an entry in the sheet', async () => {
    // Given
    const { api } = renderPage({ [ROUTES.putNewest]: { status: 204 } });
    await loaded();
    fireEvent.click(within(phoneList()).getByRole('button', { name: /^Tue, Dec 8, 2026/ }));
    const sheet = screen.getByRole('dialog', { name: 'Edit entry' });

    // When
    fireEvent.change(within(sheet).getByRole('textbox', { name: 'Note (optional)' }), {
      target: { value: 'Gym' },
    });

    fireEvent.click(within(sheet).getByRole('button', { name: 'Save' }));

    // Then
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(api.callsTo(ROUTES.putNewest)[0]?.body).toEqual({ weightKg: 112.4, note: 'Gym' });
  });

  it('should delete an entry from the sheet and offer to undo', async () => {
    // Given
    const { api } = renderPage({ [ROUTES.deleteNewest]: { status: 204 } });
    await loaded();
    fireEvent.click(within(phoneList()).getByRole('button', { name: /^Tue, Dec 8, 2026/ }));

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    // Then
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByText('Entry of Tue, Dec 8, 2026 deleted.')).toBeInTheDocument();
    expect(api.callsTo(ROUTES.deleteNewest)).toHaveLength(1);
  });

  it('should delete an entry from the table and write it back when undone', async () => {
    // Given
    const { api } = renderPage({
      [ROUTES.deleteNewest]: { status: 204 },
      [ROUTES.putNewest]: { status: 204 },
    });

    await loaded();
    fireEvent.click(screen.getByRole('button', { name: 'Delete the entry of Tue, Dec 8, 2026' }));
    const undo = await screen.findByRole('button', { name: 'Undo' });

    // When
    fireEvent.click(undo);

    // Then
    await waitFor(() => {
      expect(screen.queryByText('Entry of Tue, Dec 8, 2026 deleted.')).not.toBeInTheDocument();
    });

    expect(api.callsTo(ROUTES.putNewest)[0]?.body).toEqual({
      weightKg: 112.4,
      note: 'After the run',
    });
  });
});
