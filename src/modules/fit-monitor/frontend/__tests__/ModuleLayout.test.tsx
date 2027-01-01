import { fakeApi, ok, status, withProviders } from '#platform/frontend/testing';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import type { StatusAnswer } from '../../shared/api.ts';
import { useOpenAddWeight } from '../features/add-weight/index.ts';
import { ModuleLayout } from '../ModuleLayout.tsx';
import { ALEX, NEWEST, ROUTES, STATUS, TODAY } from '../../shared/__tests__/fixtures.ts';

const Page = () => {
  const openAddWeight = useOpenAddWeight();

  return (
    <>
      <p>Page content</p>
      <button type="button" onClick={openAddWeight}>
        Open the dialog
      </button>
    </>
  );
};

const loadedRoutes = {
  [ROUTES.status]: ok(STATUS),
  [ROUTES.ownEntries]: ok({ today: TODAY, user: ALEX, entries: [NEWEST] }),
};

const LATE_STATUS: StatusAnswer = {
  today: TODAY,
  lastEntryOn: '2026-11-29',
  daysSinceLastEntry: 9,
  reminderDue: true,
};

const openLayout = (routes: Parameters<typeof fakeApi>[0] = {}) => {
  const api = fakeApi({ ...loadedRoutes, ...routes });

  const { container } = render(
    withProviders(
      <Routes>
        <Route path="/m/fit-monitor" element={<ModuleLayout />}>
          <Route index element={<Page />} />
        </Route>
      </Routes>,
      { path: '/m/fit-monitor' },
    ),
  );

  return {
    api,
    container,
  };
};

const openDialog = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Open the dialog' }));
  return screen.getByRole('dialog', { name: 'Add weight' });
};

const TITLE_ART = '/media/modules/fit-monitor/place-title.webp';
const REMINDER_ART = '/media/modules/fit-monitor/place-reminder.webp';

const imagesIn = (container: HTMLElement) => [...container.querySelectorAll('img')];

const sourcesIn = (container: HTMLElement) =>
  imagesIn(container).map((image) => image.getAttribute('src'));

const linkTargets = (navigation: HTMLElement) =>
  within(navigation)
    .getAllByRole('link')
    .map((link) => [link.textContent, link.getAttribute('href')]);

describe('ModuleLayout', () => {
  it('should show the title and both tabs', () => {
    // When
    openLayout();

    // Then
    expect(screen.getByRole('heading', { level: 1, name: 'Fit Monitor' })).toBeInTheDocument();

    const tabTargets = [
      ['Chart', '/m/fit-monitor'],
      ['Entries', '/m/fit-monitor/entries'],
    ];

    // Both tab forms are in the document; CSS shows one of them.
    expect(screen.getAllByRole('navigation', { name: 'Views' }).map(linkTargets)).toEqual([
      tabTargets,
      tabTargets,
    ]);
  });

  it('should show the tab icons in the phone tab bar', () => {
    // When
    const { container } = openLayout();

    // Then
    const [chart, entries] = screen
      .getAllByRole('link')
      .filter((link) => !container.contains(link));

    expect(chart).toHaveTextContent('Chart');
    expect(chart?.querySelector('svg.lucide-chart-line')).toBeInTheDocument();
    expect(entries).toHaveTextContent('Entries');
    expect(entries?.querySelector('svg.lucide-list')).toBeInTheDocument();
  });

  it('should show the page under the tabs', () => {
    // When
    const { container } = openLayout();

    // Then
    // The phone tab bar is portaled to document.body, so within(container) finds only the desktop
    // tabs.
    const tabList = within(container).getByRole('navigation', { name: 'Views' });
    const page = screen.getByText('Page content');
    expect(tabList.compareDocumentPosition(page)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('should show the note when the reminder is due', async () => {
    // When
    const { container } = openLayout({ [ROUTES.status]: ok(LATE_STATUS) });

    // Then
    const note = await screen.findByText('Your last weight is 9 days old.');
    const tabList = within(container).getByRole('navigation', { name: 'Views' });
    const page = screen.getByText('Page content');
    expect(tabList.compareDocumentPosition(note)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(note.compareDocumentPosition(page)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('should hide it when it is not', async () => {
    // Given
    openLayout();

    // When
    openDialog();

    // Then
    await waitFor(() => {
      expect(screen.getByLabelText('Date')).toHaveValue('2026-12-08');
    });

    expect(screen.queryByText(/^Your last weight is/)).not.toBeInTheDocument();
  });

  it('should open the add dialog from the note', async () => {
    // Given
    openLayout({ [ROUTES.status]: ok(LATE_STATUS) });

    // When
    fireEvent.click(await screen.findByRole('button', { name: 'Add weight' }));

    // Then
    expect(screen.getByRole('dialog', { name: 'Add weight' })).toBeInTheDocument();
  });

  it('should show only the title art when no reminder is due', () => {
    // When
    const { container } = openLayout();

    // Then
    expect(sourcesIn(container)).toEqual([TITLE_ART]);
  });

  it('should show the reminder art with the note', async () => {
    // When
    const { container } = openLayout({ [ROUTES.status]: ok(LATE_STATUS) });
    await screen.findByText('Your last weight is 9 days old.');

    // Then
    expect(sourcesIn(container)).toEqual([TITLE_ART, REMINDER_ART]);
  });

  it('should leave no image when the title art is missing', () => {
    // Given
    const { container } = openLayout();

    // When
    imagesIn(container).forEach((image) => fireEvent.error(image));

    // Then
    expect(imagesIn(container)).toEqual([]);
    expect(screen.getByRole('heading', { level: 1, name: 'Fit Monitor' })).toBeInTheDocument();
  });

  it('should open the add weight dialog on today for a page', async () => {
    // Given
    openLayout();

    // When
    openDialog();

    // Then
    await waitFor(() => {
      expect(screen.getByLabelText('Date')).toHaveValue('2026-12-08');
    });
  });

  it('should warn with the weight of your entry on that date', async () => {
    // Given
    openLayout();

    // When
    openDialog();

    // Then
    expect(await screen.findByText(/^You already have/)).toHaveTextContent(
      'You already have 112.4 kg on this date. Saving replaces it.',
    );
  });

  it('should save the weight and close the dialog', async () => {
    // Given
    const { api } = openLayout({ [ROUTES.putNewest]: { status: 204 } });
    const dialog = openDialog();

    await waitFor(() => {
      expect(screen.getByLabelText('Date')).toHaveValue('2026-12-08');
    });

    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Weight' }), {
      target: { value: '112,1' },
    });

    // When
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));

    // Then
    await waitFor(() => {
      expect(screen.queryByLabelText('Date')).not.toBeInTheDocument();
    });

    expect(api.callsTo(ROUTES.putNewest)[0]?.body).toEqual({ weightKg: 112.1, note: null });
  });

  it('should keep the dialog open with the error when a value is invalid', async () => {
    // Given
    openLayout();
    const dialog = openDialog();

    await waitFor(() => {
      expect(within(dialog).getByRole('button', { name: 'Save' })).toBeEnabled();
    });

    // When
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));

    // Then
    expect(within(dialog).getByRole('textbox', { name: 'Weight' })).toHaveAccessibleDescription(
      'Enter a weight such as 72.5.',
    );
  });

  it('should close the dialog without saving', () => {
    // Given
    const { api } = openLayout();
    const dialog = openDialog();

    // When
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));

    // Then
    expect(screen.queryByLabelText('Date')).not.toBeInTheDocument();
    expect(api.calls.filter(({ method }) => method !== 'GET')).toHaveLength(0);
  });

  it('should say the date cannot be checked when your entries fail to load', async () => {
    // Given
    openLayout({ [ROUTES.ownEntries]: status(500) });

    // When
    const dialog = openDialog();

    // Then
    expect(await within(dialog).findByText("Couldn't check this date.")).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Save' })).toBeDisabled();
  });
});
