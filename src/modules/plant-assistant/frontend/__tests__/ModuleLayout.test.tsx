import { fakeApi, ok, withProviders } from '#platform/frontend/testing';
import { act, render, screen, within } from '@testing-library/react';
import i18next from 'i18next';
import { Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { usePlants } from '../features/plants/index.ts';
import { ModuleLayout } from '../ModuleLayout.tsx';

const plantDueIn = (id: number, daysUntil: number) => ({
  id,
  name: `Plant ${String(id)}`,
  description: null,
  tags: [],
  photoId: null,
  lastWateredOn: '2026-11-10',
  nextWateringOn: '2026-11-20',
  daysUntil,
  urgency: daysUntil < 0 ? 'overdue' : 'later',
});

const stubPlantsDueIn = (...days: number[]) =>
  fakeApi({
    'GET /api/m/plant-assistant/plants': ok({
      today: '2026-11-20',
      plants: days.map((daysUntil, index) => plantDueIn(index + 1, daysUntil)),
    }),
  });

const Page = () => {
  const plants = usePlants();

  return (
    <>
      <p>Page content</p>
      {plants.isSuccess && <p>Plants loaded</p>}
    </>
  );
};

const openLayout = () => {
  const { container } = render(
    withProviders(
      <Routes>
        <Route path="/m/plant-assistant" element={<ModuleLayout />}>
          <Route index element={<Page />} />
        </Route>
      </Routes>,
      { path: '/m/plant-assistant' },
    ),
  );

  return {
    tabList: within(container).getByRole('navigation'),
    mobileTabBar: within(document.body)
      .getAllByRole('navigation')
      .find((navigation) => !container.contains(navigation)),
  };
};

const linkTargets = (navigation: HTMLElement | undefined) =>
  [...(navigation?.querySelectorAll('a') ?? [])].map((link) => [
    link.textContent,
    link.getAttribute('href'),
  ]);

describe('ModuleLayout', () => {
  it('should show the page under the title and the tabs', () => {
    // When
    const { tabList } = openLayout();

    // Then
    const title = screen.getByRole('heading', { level: 1, name: 'Plant Assistant' });
    const page = screen.getByText('Page content');
    expect(title.compareDocumentPosition(tabList)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(tabList.compareDocumentPosition(page)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it.each([
    {
      language: 'en',
      label: 'Views',
      tabs: [
        ['All plants', '/m/plant-assistant'],
        ['To water today', '/m/plant-assistant/today'],
        ['Calendar', '/m/plant-assistant/calendar'],
      ],
      mobileTabs: [
        ['Plants', '/m/plant-assistant'],
        ['Today', '/m/plant-assistant/today'],
        ['Calendar', '/m/plant-assistant/calendar'],
      ],
    },
    {
      language: 'pl',
      label: 'Widoki',
      tabs: [
        ['Wszystkie rośliny', '/m/plant-assistant'],
        ['Do podlania dziś', '/m/plant-assistant/today'],
        ['Kalendarz', '/m/plant-assistant/calendar'],
      ],
      mobileTabs: [
        ['Rośliny', '/m/plant-assistant'],
        ['Dziś', '/m/plant-assistant/today'],
        ['Kalendarz', '/m/plant-assistant/calendar'],
      ],
    },
  ])(
    'should show the three tabs when the language is $language',
    async ({ language, label, tabs, mobileTabs }) => {
      // Given
      await act(() => i18next.changeLanguage(language));

      // When
      const { tabList, mobileTabBar } = openLayout();

      // Then
      expect(tabList).toHaveAccessibleName(label);
      expect(mobileTabBar).toHaveAccessibleName(label);
      expect(linkTargets(tabList)).toEqual(tabs);
      expect(linkTargets(mobileTabBar)).toEqual(mobileTabs);
    },
  );

  it('should show the tab icons in the mobile tab bar', () => {
    // When
    const { mobileTabBar } = openLayout();

    // Then
    const [plants, today, calendar] = mobileTabBar?.querySelectorAll('a') ?? [];
    expect(plants).toHaveTextContent('Plants');
    expect(plants?.querySelector('svg')).toHaveClass('lucide-sprout');
    expect(today).toHaveTextContent('Today');
    expect(today?.querySelector('svg')).toHaveClass('lucide-droplets');
    expect(calendar).toHaveTextContent('Calendar');
    expect(calendar?.querySelector('svg')).toHaveClass('lucide-calendar-days');
  });

  it.each([
    {
      language: 'en',
      dueCount: 1,
      tabs: /^All plantsTo water today1, 1 plant to waterCalendar$/,
      mobileTabs: /^Plants1Today, 1 plant to waterCalendar$/,
    },
    {
      language: 'en',
      dueCount: 2,
      tabs: /^All plantsTo water today2, 2 plants to waterCalendar$/,
      mobileTabs: /^Plants2Today, 2 plants to waterCalendar$/,
    },
    {
      language: 'pl',
      dueCount: 1,
      tabs: /^Wszystkie roślinyDo podlania dziś1, 1 roślina do podlaniaKalendarz$/,
      mobileTabs: /^Rośliny1Dziś, 1 roślina do podlaniaKalendarz$/,
    },
    {
      language: 'pl',
      dueCount: 2,
      tabs: /^Wszystkie roślinyDo podlania dziś2, 2 rośliny do podlaniaKalendarz$/,
      mobileTabs: /^Rośliny2Dziś, 2 rośliny do podlaniaKalendarz$/,
    },
    {
      language: 'pl',
      dueCount: 5,
      tabs: /^Wszystkie roślinyDo podlania dziś5, 5 roślin do podlaniaKalendarz$/,
      mobileTabs: /^Rośliny5Dziś, 5 roślin do podlaniaKalendarz$/,
    },
  ])(
    'should show a count of $dueCount only on Today when another tab is open and the language is $language',
    async ({ language, dueCount, tabs, mobileTabs }) => {
      // Given
      await act(() => i18next.changeLanguage(language));
      stubPlantsDueIn(...Array.from({ length: dueCount }, (_, index) => -index), 4);

      // When
      const { tabList, mobileTabBar } = openLayout();
      await screen.findByText('Plants loaded');

      // Then
      expect(tabList).toHaveTextContent(tabs);
      expect(mobileTabBar).toHaveTextContent(mobileTabs);
    },
  );

  it('should show no count when no plant is due', async () => {
    // Given
    stubPlantsDueIn(1, 4);

    // When
    const { tabList, mobileTabBar } = openLayout();
    await screen.findByText('Plants loaded');

    // Then
    expect(tabList).toHaveTextContent(/^All plantsTo water todayCalendar$/);
    expect(mobileTabBar).toHaveTextContent(/^PlantsTodayCalendar$/);
  });

  it('should remove the expired drafts when the module opens', () => {
    // Given
    vi.useFakeTimers({ now: Date.UTC(2026, 10, 20, 12, 5, 0), toFake: ['Date'] });

    sessionStorage.setItem(
      'plant-assistant.add-plant-draft',
      JSON.stringify({
        savedAt: Date.UTC(2026, 10, 20, 12, 0, 0),
        basis: '2026-11-20',
        values: {},
      }),
    );

    sessionStorage.setItem(
      'plant-assistant.edit-plant-draft.1',
      JSON.stringify({ savedAt: Date.UTC(2026, 10, 20, 12, 4, 0), basis: '{}', values: {} }),
    );

    // When
    openLayout();

    // Then
    expect(sessionStorage.getItem('plant-assistant.add-plant-draft')).toBeNull();
    expect(sessionStorage.getItem('plant-assistant.edit-plant-draft.1')).not.toBeNull();
  });
});
