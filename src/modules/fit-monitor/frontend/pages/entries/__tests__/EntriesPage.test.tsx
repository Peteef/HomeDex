import { fakeApi, ok, status, withProviders } from '#platform/frontend/testing';
import type { ApiCall, FakeResponse } from '#platform/frontend/testing';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Outlet, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ALEX,
  NEWEST,
  OLDEST,
  ROBIN,
  ROBIN_ENTRY,
  ROUTES,
  TODAY,
} from '../../../../shared/__tests__/fixtures.ts';
import type { Entry } from '../../../../shared/api.ts';
import type { AddWeightContext } from '../../../features/add-weight/index.ts';
import { EntriesPage } from '../EntriesPage.tsx';

const loadedRoutes = {
  [ROUTES.users]: ok({ users: [ALEX, ROBIN] }),
  [ROUTES.ownEntries]: ok({ today: TODAY, user: ALEX, entries: [NEWEST, OLDEST] }),
  [ROUTES.robinEntries]: ok({ today: TODAY, user: ROBIN, entries: [ROBIN_ENTRY] }),
};

const NO_CONTENT: FakeResponse = { status: 204 };
const BLOB_URL = 'blob:http://localhost/csv';

const fakeServerOfYourEntries = () => {
  let entries: Entry[] = [NEWEST, OLDEST];

  const remove = (call: ApiCall): FakeResponse => {
    entries = entries.filter(({ date }) => !call.url.endsWith(date));
    return NO_CONTENT;
  };

  const put = (call: ApiCall): FakeResponse => {
    const date = call.url.slice(-NEWEST.date.length);
    const written = { date, changeKg: null, ...(call.body as Omit<Entry, 'date' | 'changeKg'>) };
    entries = [written, ...entries.filter((entry) => entry.date !== date)];
    return NO_CONTENT;
  };

  return {
    [ROUTES.ownEntries]: () => ok({ today: TODAY, user: ALEX, entries }),
    [ROUTES.deleteNewest]: remove,
    [ROUTES.putNewest]: put,
  };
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

const desktopTable = () => screen.getByRole('table');
const phoneList = () => screen.getByRole('list');

const tableDates = () =>
  within(desktopTable())
    .getAllByRole('rowheader')
    .map((cell) => cell.textContent);

const picker = () => screen.getByRole('combobox', { name: 'Whose entries' });

const loaded = async () => {
  await waitFor(() => {
    expect(desktopTable()).toBeInTheDocument();
  });
};

describe('EntriesPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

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

    const [newestRow, oldestRow] = within(phoneList()).getAllByRole('button') as [
      HTMLElement,
      HTMLElement,
    ];

    expect(within(newestRow).getByText('Tue, Dec 8, 2026')).toBeInTheDocument();
    expect(within(oldestRow).getByText('Tue, Dec 1, 2026')).toBeInTheDocument();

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

    expect(within(desktopTable()).queryByRole('button')).not.toBeInTheDocument();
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

    // When
    users = [ALEX, ROBIN];
    fireEvent.focus(window);

    // Then
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Robin' })).toBeInTheDocument();
    });

    expect(picker()).toHaveValue('you');
    expect(tableDates()).toEqual(['Tue, Dec 8, 2026', 'Tue, Dec 1, 2026']);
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

  it('should show the art of the empty state when you have no entries', async () => {
    // When
    renderPage({ [ROUTES.ownEntries]: ok({ today: TODAY, user: ALEX, entries: [] }) });

    // Then
    const empty = await screen.findByText('No weights yet. Add your first one.');

    expect(empty.parentElement?.querySelector('img')).toHaveAttribute(
      'src',
      '/media/modules/fit-monitor/place-empty.webp',
    );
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

  it('should show no art when another user has no entries', async () => {
    // Given
    renderPage({ [ROUTES.robinEntries]: ok({ today: TODAY, user: ROBIN, entries: [] }) });
    await loaded();

    // When
    fireEvent.change(picker(), { target: { value: '2' } });

    // Then
    const empty = await screen.findByText('No entries');
    expect(empty.parentElement?.querySelector('img')).toBeNull();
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
    const { api } = renderPage(fakeServerOfYourEntries());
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
    const { api } = renderPage(fakeServerOfYourEntries());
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

  it('should block the other cell of an entry until its save and refresh end', async () => {
    // Given
    const server = fakeServerOfYourEntries();
    let finishNoteSave: () => void = vi.fn();

    const { api } = renderPage({
      ...server,
      [ROUTES.putNewest]: (call) =>
        new Promise<FakeResponse>((resolve) => {
          finishNoteSave = () => {
            resolve(server[ROUTES.putNewest](call));
          };
        }),
    });

    await loaded();

    fireEvent.click(
      screen.getByRole('button', { name: 'Note on Tue, Dec 8, 2026: After the run' }),
    );

    const note = screen.getByRole('textbox', { name: 'Note on Tue, Dec 8, 2026' });
    fireEvent.change(note, { target: { value: 'Gym' } });

    // When
    fireEvent.keyDown(note, { key: 'Enter' });

    // Then
    const weight = () => screen.getByRole('button', { name: /^Weight on Tue, Dec 8, 2026/ });

    await waitFor(() => {
      expect(weight()).toHaveAttribute('aria-disabled', 'true');
    });

    // When
    finishNoteSave();

    // Then
    await waitFor(() => {
      expect(weight()).toHaveAttribute('aria-disabled', 'false');
    });

    expect(
      screen.getByRole('button', { name: 'Note on Tue, Dec 8, 2026: Gym' }),
    ).toBeInTheDocument();

    expect(api.callsTo(ROUTES.putNewest).map(({ body }) => body)).toEqual([
      { weightKg: 112.4, note: 'Gym' },
    ]);
  });

  it('should say so when a save fails after another user was picked', async () => {
    // Given
    let failSave: () => void = vi.fn();

    renderPage({
      [ROUTES.putNewest]: () =>
        new Promise<FakeResponse>((resolve) => {
          failSave = () => {
            resolve(status(500));
          };
        }),
    });

    await loaded();
    fireEvent.click(screen.getByRole('button', { name: /^Weight on Tue, Dec 8, 2026/ }));
    const weight = screen.getByRole('textbox', { name: 'Weight on Tue, Dec 8, 2026' });
    fireEvent.change(weight, { target: { value: '112' } });
    fireEvent.keyDown(weight, { key: 'Enter' });
    fireEvent.change(picker(), { target: { value: '2' } });

    await waitFor(() => {
      expect(tableDates()).toEqual(['Sat, Dec 5, 2026']);
    });

    // When
    failSave();

    // Then
    expect(await screen.findByText("Couldn't save the entry. Try again.")).toBeInTheDocument();
  });

  it('should offer to import and export your entries', async () => {
    // When
    renderPage();
    await loaded();

    // Then
    expect(screen.getByRole('button', { name: 'Import CSV' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeInTheDocument();
  });

  it('should offer only the import when you have no entries', async () => {
    // When
    renderPage({ [ROUTES.ownEntries]: ok({ today: TODAY, user: ALEX, entries: [] }) });
    await screen.findByText('No weights yet. Add your first one.');

    // Then
    expect(screen.getByRole('button', { name: 'Import CSV' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Export CSV' })).not.toBeInTheDocument();
  });

  it("should offer no import or export on another user's entries", async () => {
    // Given
    renderPage();
    await loaded();

    // When
    fireEvent.change(picker(), { target: { value: '2' } });

    // Then
    await waitFor(() => {
      expect(tableDates()).toEqual(['Sat, Dec 5, 2026']);
    });

    expect(screen.queryByRole('button', { name: 'Import CSV' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Export CSV' })).not.toBeInTheDocument();
  });

  it('should download your entries oldest first as a CSV file named after you and today', async () => {
    // Given
    const createObjectURL = vi.fn<(blob: Blob) => string>().mockReturnValue(BLOB_URL);

    vi.stubGlobal(
      'URL',
      class extends URL {
        static override createObjectURL = createObjectURL;
        static override revokeObjectURL = vi.fn();
      },
    );

    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue();
    renderPage();
    await loaded();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));

    // Then
    const [link] = click.mock.contexts as HTMLAnchorElement[];
    expect(link?.download).toBe('fit-monitor-Alex-2026-12-08.csv');

    expect(await createObjectURL.mock.calls[0]?.[0].text()).toBe(
      'date,weight,note\r\n2026-12-01,112.8,\r\n2026-12-08,112.4,After the run',
    );
  });

  it('should import a CSV file after its preview and refresh your entries', async () => {
    // Given
    const imported: Entry = { date: '2026-11-30', weightKg: 113.5, note: null, changeKg: null };
    let entries: Entry[] = [NEWEST, OLDEST];

    const api = renderPage({
      [ROUTES.ownEntries]: () => ok({ today: TODAY, user: ALEX, entries }),
      [ROUTES.importEntries]: () => {
        entries = [...entries, imported];
        return ok({ added: 1, replaced: 0, unchanged: 1 });
      },
    }).api;

    await loaded();
    fireEvent.click(screen.getByRole('button', { name: 'Import CSV' }));
    const dialog = screen.getByRole('dialog', { name: 'Import CSV' });

    const file = new File(
      ['date,weight,note\n2026-11-30,"113,5",\n2026-12-01,112.8,\n2026-12-09,80,'],
      'weights.csv',
      { type: 'text/csv' },
    );

    fireEvent.change(within(dialog).getByLabelText('Choose a CSV file'), {
      target: { files: [file] },
    });

    expect(await within(dialog).findByRole('status')).toHaveTextContent(
      '1 new, 1 unchanged, 1 row has an error',
    );

    expect(within(dialog).getByRole('listitem')).toHaveTextContent(
      'Row 4: the date is after today',
    );

    // When
    fireEvent.click(within(dialog).getByRole('button', { name: 'Import' }));

    // Then
    expect(await within(dialog).findByText('Added 1, replaced 0.')).toBeInTheDocument();

    expect(api.callsTo(ROUTES.importEntries)[0]?.body).toEqual({
      rows: [{ date: '2026-11-30', weightKg: 113.5, note: null }],
    });

    await waitFor(() => {
      expect(tableDates()).toEqual(['Tue, Dec 8, 2026', 'Tue, Dec 1, 2026', 'Mon, Nov 30, 2026']);
    });
  });

  it('should close the import dialog', async () => {
    // Given
    renderPage();
    await loaded();
    fireEvent.click(screen.getByRole('button', { name: 'Import CSV' }));

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    // Then
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
