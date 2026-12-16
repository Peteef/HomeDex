import { fakeApi, ok, status, withProviders } from '#platform/frontend/testing';
import type { FakeResponse } from '#platform/frontend/testing';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Outlet, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import {
  ALEX_ON_CHART,
  CHART,
  ROBIN_ON_CHART,
  ROUTES,
  SAM_WITHOUT_ENTRIES,
  TODAY,
} from '../../../../shared/__tests__/fixtures.ts';
import type { ChartAnswer } from '../../../../shared/api.ts';
import type { AddWeightContext } from '../../../features/add-weight/index.ts';
import { ChartPage } from '../ChartPage.tsx';

const renderPage = (routes: Parameters<typeof fakeApi>[0] = { [ROUTES.chart3M]: ok(CHART) }) => {
  const api = fakeApi(routes);
  const openAddWeight = vi.fn();
  const context: AddWeightContext = { openAddWeight };

  render(
    withProviders(
      <Routes>
        <Route element={<Outlet context={context} />}>
          <Route index element={<ChartPage />} />
        </Route>
      </Routes>,
    ),
  );

  return {
    api,
    openAddWeight,
  };
};

const periodButton = (name: string) =>
  within(screen.getByRole('group', { name: 'Period' })).getByRole('button', { name });

const ROBIN_WITH_PARTNER = { ...ROBIN_ON_CHART, partnerSlot: 7 };

const NOBODY_WEIGHED_IN: ChartAnswer = { ...CHART, users: [SAM_WITHOUT_ENTRIES] };

const NOTHING_IN_PERIOD: ChartAnswer = {
  ...CHART,
  users: [{ ...ALEX_ON_CHART, entries: [], trend: [], stats: null }, SAM_WITHOUT_ENTRIES],
};

describe('ChartPage', () => {
  it('should be a region named Chart', () => {
    // When
    renderPage();

    // Then
    expect(screen.getByRole('region', { name: 'Chart' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Chart' })).toBeInTheDocument();
  });

  it('should open on 3M with the trend on', async () => {
    // When
    const { api } = renderPage();

    // Then
    expect(periodButton('3M')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('checkbox', { name: 'Trend' })).toBeChecked();

    await waitFor(() => {
      expect(api.callsTo(ROUTES.chart3M)).toHaveLength(1);
    });
  });

  it('should load 1Y when 1Y is chosen', async () => {
    // Given
    const { api } = renderPage({ [ROUTES.chart3M]: ok(CHART), [ROUTES.chart1Y]: ok(CHART) });

    // When
    fireEvent.click(periodButton('1Y'));

    // Then
    expect(periodButton('1Y')).toHaveAttribute('aria-pressed', 'true');

    await waitFor(() => {
      expect(api.callsTo(ROUTES.chart1Y)).toHaveLength(1);
    });
  });

  it('should turn the trend off when the switch is clicked', () => {
    // Given
    renderPage();

    // When
    fireEvent.click(screen.getByRole('checkbox', { name: 'Trend' }));

    // Then
    expect(screen.getByRole('checkbox', { name: 'Trend' })).not.toBeChecked();
  });

  it('should show the legend of the shown users when the period has entries', async () => {
    // When
    renderPage();

    // Then
    const legend = await screen.findByRole('list', { name: 'Legend' });

    expect(
      within(legend)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Alex', 'Robin']);
  });

  it('should show one card per shown user with entries, sorted by username', async () => {
    // Given
    const chart: ChartAnswer = {
      ...CHART,
      users: [ROBIN_ON_CHART, SAM_WITHOUT_ENTRIES, ALEX_ON_CHART],
    };

    // When
    renderPage({ [ROUTES.chart3M]: ok(chart) });

    // Then
    const cards = await screen.findByRole('list', { name: 'Statistics' });

    expect(
      within(cards)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(['AlexYou', 'Robin']);
  });

  it('should mark each card with the initial and the series colour of its user', async () => {
    // When
    renderPage();

    // Then
    const cards = await screen.findByRole('list', { name: 'Statistics' });

    const partnerMarks = within(cards)
      .getAllByRole('listitem')
      .map((card) => card.querySelector('[aria-hidden="true"]'));

    expect(partnerMarks.map((mark) => mark?.textContent)).toEqual(['A', 'R']);

    expect(partnerMarks.map((mark) => mark?.getAttribute('style'))).toEqual([
      'border-color: var(--color-dex-series-1);',
      'border-color: var(--color-dex-series-2);',
    ]);
  });

  it('should give your own card the partner button', async () => {
    // When
    renderPage();

    // Then
    const cards = await screen.findByRole('list', { name: 'Statistics' });
    const [alex] = within(cards).getAllByRole('listitem');
    const partnerButton = within(cards).getByRole('button', { name: 'Choose your partner' });

    expect(alex).toContainElement(partnerButton);
    expect(partnerButton).toHaveTextContent(/^A$/);
    expect(within(cards).getAllByRole('button')).toHaveLength(1);
  });

  it('should give other cards the plain mark with their partner sprite', async () => {
    // Given
    const chart: ChartAnswer = { ...CHART, users: [ALEX_ON_CHART, ROBIN_WITH_PARTNER] };

    // When
    renderPage({ [ROUTES.chart3M]: ok(chart) });

    // Then
    const cards = await screen.findByRole('list', { name: 'Statistics' });
    const [, robin] = within(cards).getAllByRole('listitem');

    expect(robin?.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^R$/);

    expect(robin?.querySelector('img')).toHaveAttribute(
      'src',
      '/media/modules/fit-monitor/partner-07.webp',
    );
  });

  it('should show the partner sprites in the legend', async () => {
    // Given
    const chart: ChartAnswer = { ...CHART, users: [ALEX_ON_CHART, ROBIN_WITH_PARTNER] };

    // When
    renderPage({ [ROUTES.chart3M]: ok(chart) });

    // Then
    const legend = await screen.findByRole('list', { name: 'Legend' });
    const [alex, robin] = within(legend).getAllByRole('listitem');

    expect(alex?.querySelector('img')).toBeNull();

    expect(robin?.querySelector('img')).toHaveAttribute(
      'src',
      '/media/modules/fit-monitor/partner-07.webp',
    );
  });

  it('should give your partner button your sprite', async () => {
    // Given
    const chart: ChartAnswer = { ...CHART, users: [{ ...ALEX_ON_CHART, partnerSlot: 3 }] };

    // When
    renderPage({ [ROUTES.chart3M]: ok(chart) });

    // Then
    expect(
      (await screen.findByRole('button', { name: 'Choose your partner' })).querySelector('img'),
    ).toHaveAttribute('src', '/media/modules/fit-monitor/partner-03.webp');
  });

  it('should open the picker with your current partner from your card', async () => {
    // Given
    const chart: ChartAnswer = {
      ...CHART,
      users: [ROBIN_WITH_PARTNER, { ...ALEX_ON_CHART, partnerSlot: 3 }],
    };

    renderPage({ [ROUTES.chart3M]: ok(chart) });

    // When
    fireEvent.click(await screen.findByRole('button', { name: 'Choose your partner' }));

    // Then
    const picker = screen.getByRole('dialog', { name: 'Choose your partner' });

    expect(within(picker).getByRole('button', { name: 'Partner 3' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    expect(within(picker).getByRole('button', { name: 'Partner 7' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    expect(
      within(picker).getByRole('button', { name: 'Partner 3' }).querySelector('img'),
    ).toHaveAttribute('src', '/media/modules/fit-monitor/partner-03.webp');
  });

  it('should save the chosen partner, close the picker and reload the chart', async () => {
    // Given
    const { api } = renderPage({
      [ROUTES.chart3M]: ok(CHART),
      [ROUTES.putPartner]: { status: 204 },
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Choose your partner' }));

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Partner 5' }));

    // Then
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Choose your partner' })).not.toBeInTheDocument();
    });

    expect(api.callsTo(ROUTES.putPartner)[0]?.body).toEqual({ slot: 5 });
    expect(api.callsTo(ROUTES.chart3M)).toHaveLength(2);
  });

  it('should keep the picker open and say so when the save fails', async () => {
    // Given
    renderPage({ [ROUTES.chart3M]: ok(CHART), [ROUTES.putPartner]: status(500) });
    fireEvent.click(await screen.findByRole('button', { name: 'Choose your partner' }));

    // When
    fireEvent.click(screen.getByRole('button', { name: 'No partner' }));

    // Then
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't save your partner. Try again.",
    );

    expect(screen.getByRole('dialog', { name: 'Choose your partner' })).toBeInTheDocument();
  });

  it('should show the change over the period of the answer on the cards', async () => {
    // Given
    const chart1Y: ChartAnswer = { ...CHART, period: { key: '1Y', from: '2025-12-08', to: TODAY } };
    renderPage({ [ROUTES.chart3M]: ok(CHART), [ROUTES.chart1Y]: ok(chart1Y) });
    expect(await screen.findAllByText('in 3M')).toHaveLength(2);

    // When
    fireEvent.click(periodButton('1Y'));

    // Then
    expect(await screen.findAllByText('in 1Y')).toHaveLength(2);
    expect(screen.queryByText('in 3M')).not.toBeInTheDocument();
  });

  it('should show the cards of users with entries when nobody has entries in the period', async () => {
    // When
    renderPage({ [ROUTES.chart3M]: ok(NOTHING_IN_PERIOD) });

    // Then
    const cards = await screen.findByRole('list', { name: 'Statistics' });

    expect(within(cards).getByRole('listitem')).toHaveTextContent(
      /^AAlexYouNo weights in this periodLast weigh-in/,
    );
  });

  it('should show the empty state when nobody has entries', async () => {
    // Given
    const { openAddWeight } = renderPage({ [ROUTES.chart3M]: ok(NOBODY_WEIGHED_IN) });
    expect(await screen.findByText('No weights yet. Add your first one.')).toBeInTheDocument();

    // When
    const addWeightButtons = screen.getAllByRole('button', { name: 'Add weight' });

    addWeightButtons.forEach((button) => {
      fireEvent.click(button);
    });

    // Then
    expect(addWeightButtons).toHaveLength(2);
    expect(openAddWeight).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('list', { name: 'Legend' })).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Statistics' })).not.toBeInTheDocument();
  });

  it('should say so when nobody has entries in the period', async () => {
    // When
    renderPage({ [ROUTES.chart3M]: ok(NOTHING_IN_PERIOD) });

    // Then
    expect(await screen.findByText('No weights in this period.')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Legend' })).not.toBeInTheDocument();
  });

  it('should open Add weight from the button above the chart', () => {
    // Given
    const { openAddWeight } = renderPage();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Add weight' }));

    // Then
    expect(openAddWeight).toHaveBeenCalledOnce();
  });

  it('should show a loading status until the chart loads', async () => {
    // When
    renderPage();

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    expect(await screen.findByRole('list', { name: 'Legend' })).toBeInTheDocument();
  });

  it('should say so and try again when the chart fails to load', async () => {
    // Given
    let answer = status(500);
    renderPage({ [ROUTES.chart3M]: () => answer });
    const tryAgain = await screen.findByRole('button', { name: 'Try again' });
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load the chart.");

    // When
    answer = ok(CHART);
    fireEvent.click(tryAgain);

    // Then
    expect(await screen.findByRole('list', { name: 'Legend' })).toBeInTheDocument();
  });

  it('should keep the chart while the next period loads', async () => {
    // Given
    renderPage({
      [ROUTES.chart3M]: ok(CHART),
      [ROUTES.chart1Y]: () => new Promise<FakeResponse>(() => undefined),
    });

    const legend = await screen.findByRole('list', { name: 'Legend' });

    // When
    fireEvent.click(periodButton('1Y'));

    // Then
    expect(screen.getByRole('list', { name: 'Legend' })).toBe(legend);
    expect(legend.closest('[aria-busy]')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
  });

  it('should say so when the next period fails to load', async () => {
    // Given
    renderPage({ [ROUTES.chart3M]: ok(CHART), [ROUTES.chart1Y]: status(500) });
    const legend = await screen.findByRole('list', { name: 'Legend' });
    expect(legend.closest('[aria-busy]')).toHaveAttribute('aria-busy', 'false');

    // When
    fireEvent.click(periodButton('1Y'));

    // Then
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load the chart.");
    expect(screen.queryByRole('list', { name: 'Legend' })).not.toBeInTheDocument();
  });
});
