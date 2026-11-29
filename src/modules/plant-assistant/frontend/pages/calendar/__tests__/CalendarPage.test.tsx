import { fakeApi, ok, status, withProviders } from '#platform/frontend/testing';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import { CalendarPage } from '../CalendarPage.tsx';
import { BUSY_NOVEMBER, novemberWeeks, TODAY, WATERED_NOVEMBER } from './calendarFixtures.ts';

const CALENDAR = 'GET /api/m/plant-assistant/calendar';

const NOVEMBER = {
  today: TODAY,
  month: '2026-11',
  weeks: novemberWeeks(BUSY_NOVEMBER, WATERED_NOVEMBER),
};

type Routes = Parameters<typeof fakeApi>[0];

const openPage = (routes: Routes = {}) => {
  const api = fakeApi({ [CALENDAR]: ok(NOVEMBER), ...routes });
  render(withProviders(<CalendarPage />));
  return api;
};

// Phones and desktops each get their own grid; the page shows one by screen width, so both are
// in the document here. The phone grid comes first.
const phoneGrid = () => within(screen.getAllByRole('table')[0] ?? document.body);
const desktopGrid = () => within(screen.getAllByRole('table')[1] ?? document.body);

const dayList = () =>
  within(screen.getByRole('heading', { level: 4 }).parentElement ?? document.body);

describe('CalendarPage', () => {
  it("should show today's month, with today selected and its plants and waterings listed", async () => {
    // When
    openPage();

    // Then
    expect(await screen.findByRole('heading', { name: 'November 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 4 })).toHaveTextContent('Friday, November 20');

    expect(
      dayList()
        .getAllByRole('button')
        .map((row) => row.textContent),
    ).toEqual(["Bulbasaur's fern3 days overdue", "Oddish's aloeToday", "Hoppip's clover"]);
  });

  it('should be the Watering calendar section, a phone grid and a desktop grid', async () => {
    // When
    openPage();

    // Then
    expect(screen.getByRole('region', { name: 'Watering calendar' })).toBeInTheDocument();
    await screen.findByRole('heading', { name: 'November 2026' });
    expect(screen.getAllByRole('table')[0]?.parentElement).toHaveClass('lg:hidden');
    expect(screen.getAllByRole('table')[1]?.parentElement).toHaveClass('hidden lg:block');

    expect(screen.getByRole('heading', { level: 4 }).parentElement?.parentElement).toHaveClass(
      'lg:hidden',
    );
  });

  it("should list another day's plants when it is selected", async () => {
    // Given
    openPage();
    await screen.findByRole('heading', { name: 'November 2026' });

    // When
    fireEvent.click(phoneGrid().getByRole('button', { name: /^Tuesday, November 24/ }));

    // Then
    expect(screen.getByRole('heading', { level: 4 })).toHaveTextContent('Tuesday, November 24');
    expect(dayList().getAllByRole('button')).toHaveLength(5);
  });

  it("should list a past day's waterings when it is selected", async () => {
    // Given
    openPage();
    await screen.findByRole('heading', { name: 'November 2026' });

    // When
    fireEvent.click(phoneGrid().getByRole('button', { name: /^Wednesday, November 18/ }));

    // Then
    expect(screen.getByRole('heading', { level: 4 })).toHaveTextContent('Wednesday, November 18');

    expect(
      within(dayList().getByRole('list', { name: 'Watered' }))
        .getAllByRole('button')
        .map((row) => row.textContent),
    ).toEqual(["Hoppip's clover", "Sunkern's sunflower"]);
  });

  it('should go back from the current month', async () => {
    // When
    openPage();

    // Then
    expect(await screen.findByRole('button', { name: 'Previous month' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Next month' })).toBeEnabled();
  });

  it('should not go further than 12 months back', async () => {
    // When
    openPage({ [CALENDAR]: ok({ ...NOVEMBER, today: '2027-11-20' }) });

    // Then
    expect(await screen.findByRole('button', { name: 'Previous month' })).toBeDisabled();
  });

  it('should show the next month, then come back to today', async () => {
    // Given
    const december = { today: TODAY, month: '2026-12', weeks: novemberWeeks() };
    const api = openPage({ [`${CALENDAR}?month=2026-12`]: ok(december) });
    fireEvent.click(await screen.findByRole('button', { name: 'Next month' }));
    expect(await screen.findByRole('heading', { name: 'December 2026' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeEnabled();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));

    // Then
    expect(await screen.findByRole('heading', { name: 'November 2026' })).toBeInTheDocument();
    expect(api.callsTo(`${CALENDAR}?month=2026-12`)).toHaveLength(1);
  });

  it('should not go further than 12 months ahead', async () => {
    // When
    openPage({ [CALENDAR]: ok({ ...NOVEMBER, today: '2025-11-20' }) });

    // Then
    expect(await screen.findByRole('button', { name: 'Next month' })).toBeDisabled();
  });

  it('should open the details of a plant, without edit or delete', async () => {
    // Given
    openPage({
      'GET /api/m/plant-assistant/plants/1': ok({
        today: TODAY,
        plant: {
          id: 1,
          name: "Bulbasaur's fern",
          description: 'Likes shade.',
          tags: [],
          photoId: null,
          lastWateredOn: '2026-11-10',
          nextWateringOn: '2026-11-17',
          daysUntil: -3,
          urgency: 'overdue',
          summerIntervalDays: 7,
          winterIntervalDays: 7,
          currentSeason: 'winter',
        },
      }),
    });

    await screen.findByRole('heading', { name: 'November 2026' });

    // When
    fireEvent.click(desktopGrid().getByRole('button', { name: /^Bulbasaur's fern/ }));

    // Then
    const details = screen.getByRole('dialog', { name: "Bulbasaur's fern" });
    expect(await within(details).findByText('Likes shade.')).toBeInTheDocument();
    expect(within(details).queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
  });

  it('should open the details of a plant watered on a past day', async () => {
    // Given
    openPage({
      'GET /api/m/plant-assistant/plants/8': ok({
        today: TODAY,
        plant: {
          id: 8,
          name: "Hoppip's clover",
          description: 'Likes sun.',
          tags: [],
          photoId: null,
          lastWateredOn: '2026-11-20',
          nextWateringOn: '2026-11-27',
          daysUntil: 7,
          urgency: 'later',
          summerIntervalDays: 7,
          winterIntervalDays: 7,
          currentSeason: 'winter',
        },
      }),
    });

    await screen.findByRole('heading', { name: 'November 2026' });

    const pastDay = desktopGrid()
      .getByText(/^Wednesday, November 18/)
      .closest('td');

    // When
    fireEvent.click(
      within(pastDay ?? document.body).getByRole('button', { name: "Hoppip's clover, watered" }),
    );

    // Then
    const details = screen.getByRole('dialog', { name: "Hoppip's clover" });
    expect(await within(details).findByText('Likes sun.')).toBeInTheDocument();
  });

  it('should show a whole day in a dialog from more on desktop', async () => {
    // Given
    openPage();
    await screen.findByRole('heading', { name: 'November 2026' });

    // When
    fireEvent.click(desktopGrid().getByRole('button', { name: /^\+2 more/ }));

    // Then
    const day = screen.getByRole('dialog', { name: 'Tuesday, November 24' });
    expect(within(day).getAllByRole('listitem')).toHaveLength(5);
  });

  it('should close the day and open the details of a plant picked in it', async () => {
    // Given
    openPage({
      'GET /api/m/plant-assistant/plants/7': ok({
        today: TODAY,
        plant: {
          id: 7,
          name: "Paras's moss",
          description: 'Likes shade.',
          tags: [],
          photoId: null,
          lastWateredOn: '2026-11-17',
          nextWateringOn: '2026-11-24',
          daysUntil: 4,
          urgency: 'later',
          summerIntervalDays: 7,
          winterIntervalDays: 7,
          currentSeason: 'winter',
        },
      }),
    });

    await screen.findByRole('heading', { name: 'November 2026' });
    fireEvent.click(desktopGrid().getByRole('button', { name: /^\+2 more/ }));
    const day = screen.getByRole('dialog', { name: 'Tuesday, November 24' });

    // When
    fireEvent.click(within(day).getByRole('button', { name: /^Paras's moss/ }));

    // Then
    expect(screen.queryByRole('dialog', { name: 'Tuesday, November 24' })).not.toBeInTheDocument();
    const details = screen.getByRole('dialog', { name: "Paras's moss" });
    expect(await within(details).findByText('Likes shade.')).toBeInTheDocument();
  });

  it('should close the details of a plant someone else deletes', async () => {
    // Given
    let deleted = false;
    const calendar = () => ok(deleted ? { ...NOVEMBER, weeks: novemberWeeks() } : NOVEMBER);
    openPage({ [CALENDAR]: calendar, 'GET /api/m/plant-assistant/plants/1': status(404) });
    await screen.findByRole('heading', { name: 'November 2026' });
    fireEvent.click(desktopGrid().getByRole('button', { name: /^Bulbasaur's fern/ }));
    expect(screen.getByRole('dialog', { name: "Bulbasaur's fern" })).toBeInTheDocument();

    // When
    deleted = true;
    fireEvent.focus(window);

    // Then
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('should offer to try again when the calendar cannot be loaded', async () => {
    // Given
    const api = openPage({ [CALENDAR]: status(400) });
    expect(await screen.findByRole('alert')).toHaveTextContent("Can't load the calendar.");

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    // Then
    await waitFor(() => {
      expect(api.callsTo(CALENDAR)).toHaveLength(2);
    });
  });

  it('should show the month in Polish', async () => {
    // Given
    openPage();
    await screen.findByRole('heading', { name: 'November 2026' });

    // When
    await act(() => i18next.changeLanguage('pl'));

    // Then
    expect(screen.getByRole('heading', { name: 'listopad 2026' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Kalendarz podlewania' })).toBeInTheDocument();
  });
});
