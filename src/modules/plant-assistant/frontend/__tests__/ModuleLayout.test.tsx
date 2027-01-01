import { fakeApi, ok, withProviders } from '#platform/frontend/testing';
import { render, screen, within } from '@testing-library/react';
import i18next from 'i18next';
import { Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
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
  afterEach(async () => {
    vi.useRealTimers();
    await i18next.changeLanguage('en');
  });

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
      names: ['All plants', 'To water today', 'Calendar'],
      shortNames: ['Plants', 'Today', 'Calendar'],
    },
    {
      language: 'pl',
      label: 'Widoki',
      names: ['Wszystkie rośliny', 'Do podlania dziś', 'Kalendarz'],
      shortNames: ['Rośliny', 'Dziś', 'Kalendarz'],
    },
  ])(
    'should show the three tabs when the language is $language',
    async ({ language, label, names, shortNames }) => {
      // Given
      await i18next.changeLanguage(language);

      // When
      const { tabList, mobileTabBar } = openLayout();

      // Then
      const paths = [
        '/m/plant-assistant',
        '/m/plant-assistant/today',
        '/m/plant-assistant/calendar',
      ];

      expect(tabList).toHaveAccessibleName(label);
      expect(mobileTabBar).toHaveAccessibleName(label);
      expect(linkTargets(tabList)).toEqual(names.map((name, index) => [name, paths[index]]));

      expect(linkTargets(mobileTabBar)).toEqual(
        shortNames.map((name, index) => [name, paths[index]]),
      );
    },
  );

  it('should show the tab icons in the mobile tab bar', () => {
    // When
    openLayout();

    // Then
    const iconOf = (name: string) => screen.getByRole('link', { name }).querySelector('svg');
    expect(iconOf('Plants')).toHaveClass('lucide-sprout');
    expect(iconOf('Today')).toHaveClass('lucide-droplets');

    const [, calendar] = screen.getAllByRole('link', { name: 'Calendar' });
    expect(calendar?.querySelector('svg')).toHaveClass('lucide-calendar-days');
  });

  it.each([
    {
      language: 'en',
      name: 'To water today, 2 plants to water',
      shortName: 'Today, 2 plants to water',
    },
    {
      language: 'pl',
      name: 'Do podlania dziś, 2 rośliny do podlania',
      shortName: 'Dziś, 2 rośliny do podlania',
    },
  ])(
    'should show the due count on Today when another tab is open and the language is $language',
    async ({ language, name, shortName }) => {
      // Given
      await i18next.changeLanguage(language);
      stubPlantsDueIn(-2, 0, 4);

      // When
      openLayout();

      // Then
      expect(await screen.findByRole('link', { name })).toHaveTextContent('2');
      expect(screen.getByRole('link', { name: shortName })).toHaveTextContent('2');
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
