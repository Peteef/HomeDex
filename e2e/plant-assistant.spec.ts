import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page, TestInfo } from '@playwright/test';
import { definedProps } from '../src/platform/shared/objects/definedProps.ts';
import { E2E_SECOND_USER, PROJECTS } from './fixtures.ts';
import {
  PLANT_ASSISTANT_PATH,
  SAMPLE_PLANTS,
  stubCalendar,
  stubPlants,
  stubWatering,
} from './plantAssistant.ts';
import { E2E_GREETING, fixClock, LATE_EVENING, MORNING, signIn } from './session.ts';

const isPhone = (testInfo: TestInfo): boolean => testInfo.project.use.isMobile === true;

const REAL_API_PROJECTS: string[] = [PROJECTS.iphone13Mini, PROJECTS.desktopChrome];
const FILTER_PROJECTS: string[] = [PROJECTS.iphone13Mini, PROJECTS.desktopSafari];
const LONG_AGO = '2025-01-01';
const DAY_MS = 86_400_000;
const MIN_TOUCH_TARGET = 44;
const NOTICE_TO_TAB_BAR_GAP = 24;
const PLANTS_API = '/api/m/plant-assistant/plants';
const DESKTOP_SCREEN = { width: 1440, height: 800 };
const LARGE_SCREEN = { width: 1920, height: 1080 };

const title = (page: Page) => page.getByRole('heading', { level: 1, name: 'Plant Assistant' });
const viewHeadings = (page: Page) => page.getByRole('heading', { level: 2 });
const tabBar = (page: Page) => page.getByRole('navigation', { name: 'Views' });

const plantRows = (page: Page) =>
  page.getByRole('region', { name: 'All plants' }).getByRole('list').first().locator(':scope > li');

const rowButtons = (page: Page) => plantRows(page).locator(':scope > button');

const details = (page: Page, name: string) => page.getByRole('dialog', { name });

// The dialog fades in, and axe would measure the contrast of half-transparent text. A cancelled
// animation (Safari cancels transitions while the form changes) rejects, but it no longer runs.
const finishAnimations = (element: Element) =>
  Promise.all(
    element
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished.catch(() => animation)),
  );

// A generated test image, never a real photo: a gradient drawn in the page, as PNG.
const generatedImage = async (page: Page, width: number, height: number): Promise<Buffer> => {
  const dataUrl = await page.evaluate(
    ([w, h]) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const context = canvas.getContext('2d');

      if (context !== null) {
        const gradient = context.createLinearGradient(0, 0, w, h);
        gradient.addColorStop(0, '#2f7d32');
        gradient.addColorStop(1, '#f2c94c');
        context.fillStyle = gradient;
        context.fillRect(0, 0, w, h);
      }

      return canvas.toDataURL('image/png');
    },
    [width, height] as const,
  );

  return Buffer.from(dataUrl.split(',')[1] ?? '', 'base64');
};

const todayBoard = (page: Page) => page.getByRole('region', { name: 'To water today' });

const createPlant = async (
  page: Page,
  name: string,
  lastWateredOn: string,
  intervalDays: number,
): Promise<number> => {
  const response = await page.request.post(PLANTS_API, {
    data: {
      name,
      description: null,
      tags: [],
      summerIntervalDays: intervalDays,
      winterIntervalDays: intervalDays,
      lastWateredOn,
    },
  });

  const { plant } = (await response.json()) as { plant: { id: number } };
  return plant.id;
};

const createOverduePlant = (page: Page, name: string): Promise<number> =>
  createPlant(page, name, LONG_AGO, 7);

// The server's today is in the household time zone, so two days back in UTC is before it.
const twoDaysAgo = (): string => new Date(Date.now() - 2 * DAY_MS).toISOString().slice(0, 10);

const deletePlant = async (page: Page, id: number): Promise<void> => {
  await page.request.delete(`${PLANTS_API}/${String(id)}`, { data: {} });
};

const todayTabCount = async (page: Page): Promise<number> => {
  const text = await tabBar(page)
    .getByRole('link', { name: /^Today/ })
    .textContent();

  return Number(/(\d+) plants? to water/.exec(text ?? '')?.[1] ?? 0);
};

const homeTile = (page: Page) => page.getByRole('link', { name: /^No\. \d+ Plant Assistant/ });

const homeTileCount = async (page: Page): Promise<number> => {
  const text = await homeTile(page).textContent();
  return Number(/(\d+) waiting/.exec(text ?? '')?.[1] ?? 0);
};

const openSamplePlants = async (page: Page): Promise<void> => {
  await stubPlants(page, SAMPLE_PLANTS);
  await page.goto(PLANT_ASSISTANT_PATH);
  await expect(plantRows(page)).toHaveCount(SAMPLE_PLANTS.length);
};

test.describe('plant assistant', () => {
  test.beforeEach(async ({ page }) => {
    await fixClock(page);
    await signIn(page);
  });

  test('should open the module from its tile', async ({ page }) => {
    // Given
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: E2E_GREETING })).toBeVisible();

    // When
    await page.getByRole('link', { name: /Plant Assistant/ }).click();

    // Then
    await expect(page).toHaveURL(PLANT_ASSISTANT_PATH);
    await expect(title(page)).toBeVisible();
  });

  test('should switch views with the tab bar on a phone', async ({ page }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Desktops switch views with the tabs at the top');

    // Given
    await page.goto(PLANT_ASSISTANT_PATH);
    await expect(viewHeadings(page)).toHaveText(['All plants']);

    // When
    await tabBar(page).getByRole('link', { name: 'Today' }).click();

    // Then
    await expect(page).toHaveURL(`${PLANT_ASSISTANT_PATH}/today`);
    await expect(viewHeadings(page)).toHaveText(['To water today']);

    // When
    await tabBar(page).getByRole('link', { name: 'Calendar' }).click();

    // Then
    await expect(page).toHaveURL(`${PLANT_ASSISTANT_PATH}/calendar`);
    await expect(viewHeadings(page)).toHaveText(['Watering calendar']);

    await expect(tabBar(page).getByRole('link', { name: 'Calendar' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('should keep the footer above the tab bar at the end of the page on a phone', async ({
    page,
  }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Desktops have no tab bar');

    // Given
    await page.goto(PLANT_ASSISTANT_PATH);
    await expect(title(page)).toBeVisible();

    // When
    await page.evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
    });

    // Then
    const footer = await page.getByRole('contentinfo').boundingBox();
    const bar = await tabBar(page).boundingBox();
    expect(footer).not.toBeNull();
    expect(bar).not.toBeNull();
    expect((footer?.y ?? 0) + (footer?.height ?? 0)).toBeLessThanOrEqual(bar?.y ?? 0);
  });

  test('should show the undo notice above the tab bar on a phone', async ({ page }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Desktops have no tab bar');

    // Given
    await stubPlants(page, SAMPLE_PLANTS);
    await stubWatering(page);
    await page.goto(`${PLANT_ASSISTANT_PATH}/today`);

    // When
    await page.getByRole('button', { name: "Watered: Bulbasaur's fern" }).click();

    // Then
    const message = page.getByText("Bulbasaur's fern watered.");
    await expect(message).toBeVisible();
    const notice = await message.locator('..').boundingBox();
    const bar = await tabBar(page).boundingBox();
    const noticeBottom = (notice?.y ?? 0) + (notice?.height ?? 0);
    expect((bar?.y ?? 0) - noticeBottom).toBeCloseTo(NOTICE_TO_TAB_BAR_GAP, 0);
  });

  test('should switch views with the tabs on desktop', async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo), 'Phones switch views with the tab bar');

    // Given
    await page.goto(PLANT_ASSISTANT_PATH);

    await expect(page.getByRole('link', { name: 'All plants' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    // When
    await page.getByRole('link', { name: 'To water today' }).click();

    // Then
    await expect(page).toHaveURL(`${PLANT_ASSISTANT_PATH}/today`);
    await expect(viewHeadings(page)).toHaveText(['To water today']);

    // When
    await page.getByRole('link', { name: 'Calendar' }).click();

    // Then
    await expect(page).toHaveURL(`${PLANT_ASSISTANT_PATH}/calendar`);
    await expect(viewHeadings(page)).toHaveText(['Watering calendar']);
  });

  test('should list the plants by name with their urgency', async ({ page }) => {
    // When
    await openSamplePlants(page);

    // Then
    const names = await rowButtons(page).evaluateAll((rows) => rows.map((row) => row.textContent));

    expect(names).toEqual([
      "Bellsprout's trailing pothos on the top shelf of the tall bookcaseIn 2 days",
      "Bulbasaur's fern3 days overdue",
      "Cacnea's cactusTomorrow",
      "Oddish's aloeToday",
      "Tangela's ivyIn 9 days",
    ]);

    await expect(rowButtons(page).nth(1)).toHaveAccessibleName("Bulbasaur's fern 3 days overdue");
  });

  test('should show the plants as cards in rows of three or more on desktop', async ({
    page,
  }, testInfo) => {
    test.skip(isPhone(testInfo), 'Phones keep the list');

    // When
    await openSamplePlants(page);

    // Then
    const tops = await rowButtons(page).evaluateAll((cards) =>
      cards.map((card) => Math.round(card.getBoundingClientRect().top)),
    );

    expect(tops.filter((top) => top === tops[0]).length).toBeGreaterThanOrEqual(3);

    // When
    await rowButtons(page).nth(1).click();

    // Then
    await expect(details(page, "Bulbasaur's fern").getByText('Every 14 days')).toBeVisible();
  });

  test('should keep the plants in a list on a phone', async ({ page }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Desktops show cards');

    // When
    await openSamplePlants(page);

    // Then
    const tops = await rowButtons(page).evaluateAll((rows) =>
      rows.map((row) => row.getBoundingClientRect().top),
    );

    const widths = await rowButtons(page).evaluateAll((rows) =>
      rows.map((row) => row.getBoundingClientRect().width),
    );

    const listWidth = await page
      .getByRole('region', { name: 'All plants' })
      .getByRole('list')
      .first()
      .evaluate((list) => list.getBoundingClientRect().width);

    expect(widths.every((width) => width === listWidth)).toBe(true);
    expect(tops.toSorted((a, b) => a - b)).toEqual(tops);
    expect(new Set(tops).size).toBe(tops.length);
  });

  test('should open the details as a bottom sheet on a phone', async ({ page }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Desktops show a centred dialog');

    // Given
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openSamplePlants(page);

    // When
    await page.getByRole('button', { name: /Bulbasaur's fern/ }).click();

    // Then
    const sheet = details(page, "Bulbasaur's fern");
    await expect(sheet.getByText('Every 14 days')).toBeVisible();
    const box = await sheet.boundingBox();
    const viewport = page.viewportSize();
    expect(box?.x).toBe(0);
    expect(box?.width).toBe(viewport?.width);
    expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBe(viewport?.height);
  });

  test('should open the details as a centred dialog on desktop', async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo), 'Phones show a bottom sheet');

    // Given
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openSamplePlants(page);

    // When
    await page.getByRole('button', { name: /Bulbasaur's fern/ }).click();

    // Then
    const dialog = details(page, "Bulbasaur's fern");
    await expect(dialog.getByText('Every 14 days')).toBeVisible();
    const box = await dialog.boundingBox();
    const viewport = page.viewportSize();
    const middle = (box?.x ?? 0) + (box?.width ?? 0) / 2;
    expect(Math.abs(middle - (viewport?.width ?? 0) / 2)).toBeLessThanOrEqual(1);
    expect(box?.width).toBeLessThan(viewport?.width ?? 0);
  });

  for (const [time, at] of [
    ['day', MORNING],
    ['night', LATE_EVENING],
  ] as const) {
    test(`should have no accessibility or colour contrast violations by ${time}`, async ({
      page,
    }, testInfo) => {
      // Given
      await fixClock(page, at);
      await openSamplePlants(page);

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`plant assistant by ${time}.png`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      });
    });

    test(`should have no accessibility or colour contrast violations in the details by ${time}`, async ({
      page,
    }, testInfo) => {
      // Given
      await fixClock(page, at);
      await openSamplePlants(page);
      await page.getByRole('button', { name: /Bulbasaur's fern/ }).click();
      const dialog = details(page, "Bulbasaur's fern");
      await expect(dialog.getByText('Every 14 days')).toBeVisible();
      await dialog.evaluate(finishAnimations);

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`plant details by ${time}.png`, {
        body: await page.screenshot(),
        contentType: 'image/png',
      });
    });

    test(`should have no accessibility or colour contrast violations in the delete question by ${time}`, async ({
      page,
    }, testInfo) => {
      // Given
      await fixClock(page, at);
      await openSamplePlants(page);
      await page.getByRole('button', { name: /Bulbasaur's fern/ }).click();
      await details(page, "Bulbasaur's fern").getByRole('button', { name: 'Delete' }).click();
      const question = page.getByRole('dialog', { name: "Delete Bulbasaur's fern?" });
      await expect(question.getByRole('button', { name: 'Delete' })).toBeVisible();
      await question.evaluate(finishAnimations);

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`delete question by ${time}.png`, {
        body: await page.screenshot(),
        contentType: 'image/png',
      });
    });
  }

  // Checks the frontend and backend agree, against the real API, once on a phone and once on
  // desktop. Projects share one server, so each run names its own plant.
  test('should add, edit and delete a plant', async ({ page }, testInfo) => {
    test.skip(
      !REAL_API_PROJECTS.includes(testInfo.project.name),
      'Runs against the real API once per device kind',
    );

    // Given
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const name = `Oddish ${testInfo.project.name} ${String(Date.now())}`;
    const row = plantRows(page).filter({ hasText: name });
    await page.goto(PLANT_ASSISTANT_PATH);

    // When
    await page.getByRole('button', { name: 'Add plant' }).click();
    const form = page.getByRole('dialog', { name: 'Add a plant' });
    await form.getByLabel('Name').fill(name);
    await form.getByLabel('New tag').fill('Windowsill');
    await form.getByLabel('New tag').press('Enter');
    await form.getByLabel('New tag').fill('Sunny');
    await form.getByRole('button', { name: 'Add', exact: true }).click();
    await form.getByLabel('Summer').fill('5');
    await form.getByLabel('Winter').fill('10');
    await form.getByRole('button', { name: 'Save' }).click();

    // Then
    await expect(form).toBeHidden();
    await expect(row).toContainText('WindowsillSunny');

    // When
    await row.getByRole('button', { name }).click();
    const details = page.getByRole('dialog', { name });
    await details.getByRole('button', { name: 'Edit' }).click();
    const editForm = page.getByRole('dialog', { name: `Edit ${name}` });
    await editForm.getByLabel('Winter').fill('21');
    await editForm.getByRole('button', { name: 'Save' }).click();

    // Then
    await expect(details.getByText('Every 21 days')).toBeVisible();

    // When
    await details.getByRole('button', { name: 'Delete' }).click();
    const question = page.getByRole('dialog', { name: `Delete ${name}?` });
    await expect(question.getByRole('button', { name: 'Cancel' })).toHaveCount(0);
    await question.getByRole('button', { name: 'Delete' }).click();

    // Then
    await expect(question).toBeHidden();
    await expect(row).toHaveCount(0);
  });

  test('should water a plant before its date from its details and undo it', async ({
    page,
  }, testInfo) => {
    test.skip(
      !REAL_API_PROJECTS.includes(testInfo.project.name),
      'Runs against the real API once per device kind',
    );

    // Given
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const name = `Tangela ${testInfo.project.name} ${String(Date.now())}`;
    const id = await createPlant(page, name, twoDaysAgo(), 30);
    await page.goto(PLANT_ASSISTANT_PATH);
    const row = plantRows(page).filter({ hasText: name }).getByRole('button', { name });
    const plantDetails = details(page, name);
    const dates = plantDetails.locator('dl');
    const rowBefore = await row.textContent();
    await row.click();
    await expect(dates).toContainText('Next watering');
    const datesBefore = await dates.textContent();

    // When
    await plantDetails.getByRole('button', { name: `Watered: ${name}` }).click();

    // Then
    await expect(plantDetails).toBeHidden();
    await expect(page.getByText(`${name} watered.`)).toBeVisible();
    await expect(row).toContainText('In 30 days');

    // When
    await page.getByRole('button', { name: 'Undo' }).click();

    // Then
    await expect(page.getByText(`${name} watered.`)).toBeHidden();
    await expect(row).toHaveText(rowBefore ?? '');
    await row.click();
    await expect(dates).toHaveText(datesBefore ?? '');

    await deletePlant(page, id);
  });

  test('should bring back an unsaved new plant after closing the form and after a reload', async ({
    page,
  }, testInfo) => {
    // Given
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openSamplePlants(page);
    const addPlant = page.getByRole('button', { name: 'Add plant' });
    const form = page.getByRole('dialog', { name: 'Add a plant' });
    const note = form.getByText('Unsaved changes restored.');
    await addPlant.click();
    await form.getByLabel('Name').fill('Oddish');
    await form.getByLabel('Summer').fill('5');
    await form.getByRole('button', { name: 'Close' }).click();
    await expect(form).toBeHidden();

    // When
    await addPlant.click();

    // Then
    await expect(note).toBeVisible();
    await expect(form.getByLabel('Name')).toHaveValue('Oddish');

    await testInfo.attach('restored new plant.png', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });

    // When
    await page.reload();
    await addPlant.click();

    // Then
    await expect(note).toBeVisible();
    await expect(form.getByLabel('Name')).toHaveValue('Oddish');
    await expect(form.getByLabel('Summer')).toHaveValue('5');

    // When
    await form.getByRole('button', { name: 'Start over' }).click();

    // Then
    await expect(note).toBeHidden();
    await expect(form.getByLabel('Name')).toHaveValue('');
    await expect(form.getByLabel('Summer')).toHaveValue('');
  });

  test('should ask for no next watering when editing, and bring back an unsaved edit', async ({
    page,
  }, testInfo) => {
    // Given
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openSamplePlants(page);
    const plant = details(page, "Bulbasaur's fern");
    const form = page.getByRole('dialog', { name: "Edit Bulbasaur's fern" });
    await page.getByRole('button', { name: /Bulbasaur's fern/ }).click();

    // When
    await plant.getByRole('button', { name: 'Edit' }).click();

    // Then
    await expect(form.getByLabel('Winter')).toHaveValue('14');
    await expect(form.getByLabel('Next watering')).toHaveCount(0);
    await expect(form.getByLabel('Last watered')).toHaveCount(0);

    // When
    await form.getByLabel('Winter').fill('21');
    await form.getByRole('button', { name: 'Close' }).click();
    await plant.getByRole('button', { name: 'Edit' }).click();

    // Then
    await expect(form.getByText('Unsaved changes restored.')).toBeVisible();
    await expect(form.getByLabel('Winter')).toHaveValue('21');

    await testInfo.attach('restored edit.png', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
  });

  test('should open a new plant with its own values after a plant with an unsaved edit is deleted', async ({
    page,
  }, testInfo) => {
    test.skip(
      !REAL_API_PROJECTS.includes(testInfo.project.name),
      'Runs against the real API once per device kind',
    );

    // Given
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const deletedName = `Weepinbell ${testInfo.project.name} ${String(Date.now())}`;
    const newName = `Victreebel ${testInfo.project.name} ${String(Date.now())}`;

    const openRow = (name: string) =>
      plantRows(page).filter({ hasText: name }).getByRole('button', { name }).click();

    await createPlant(page, deletedName, twoDaysAgo(), 7);
    await page.goto(PLANT_ASSISTANT_PATH);
    await openRow(deletedName);
    const deletedDetails = details(page, deletedName);
    await deletedDetails.getByRole('button', { name: 'Edit' }).click();
    const deletedForm = page.getByRole('dialog', { name: `Edit ${deletedName}` });
    await deletedForm.getByLabel('Winter').fill('21');
    await deletedForm.getByRole('button', { name: 'Close' }).click();
    await deletedDetails.getByRole('button', { name: 'Delete' }).click();
    const question = page.getByRole('dialog', { name: `Delete ${deletedName}?` });
    await question.getByRole('button', { name: 'Delete' }).click();
    await expect(question).toBeHidden();
    const id = await createPlant(page, newName, twoDaysAgo(), 30);
    await page.reload();

    // When
    await openRow(newName);
    await details(page, newName).getByRole('button', { name: 'Edit' }).click();

    // Then
    const form = page.getByRole('dialog', { name: `Edit ${newName}` });
    await expect(form.getByLabel('Name')).toHaveValue(newName);
    await expect(form.getByLabel('Winter')).toHaveValue('30');
    await expect(form.getByText('Unsaved changes restored.')).toHaveCount(0);

    await deletePlant(page, id);
  });

  for (const [time, at] of [
    ['day', MORNING],
    ['night', LATE_EVENING],
  ] as const) {
    test(`should have no accessibility or colour contrast violations in the plant form by ${time}`, async ({
      page,
    }, testInfo) => {
      // Given
      await fixClock(page, at);
      await openSamplePlants(page);

      await page.route('**/api/m/plant-assistant/tags', (route) =>
        route.fulfill({ json: { tags: ['Living room', 'Shade'] } }),
      );

      const addPlant = page.getByRole('button', { name: 'Add plant' });
      await addPlant.click();
      const form = page.getByRole('dialog', { name: 'Add a plant' });
      await form.getByLabel('New tag').fill('Windowsill');
      await form.getByLabel('New tag').press('Enter');
      await form.getByRole('button', { name: 'Close' }).click();
      await addPlant.click();
      await expect(form.getByText('Unsaved changes restored.')).toBeVisible();
      await form.getByRole('button', { name: 'Save' }).click();
      await expect(form.getByText('Enter a name.')).toBeVisible();
      await form.evaluate(finishAnimations);

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`plant form by ${time}.png`, {
        body: await page.screenshot(),
        contentType: 'image/png',
      });
    });
  }

  test('should search the plants and filter them by tag', async ({ page }, testInfo) => {
    test.skip(
      !FILTER_PROJECTS.includes(testInfo.project.name),
      'Runs once on a phone and once on desktop',
    );

    // Given
    await openSamplePlants(page);
    const search = page.getByRole('searchbox', { name: 'Search plants' });

    // When
    await search.fill('BULBASAUR');

    // Then
    await expect(rowButtons(page)).toHaveText(["Bulbasaur's fern3 days overdue"]);

    // When
    await search.fill('');
    await page.getByRole('button', { name: 'Show plants tagged Living room' }).first().click();

    // Then
    await expect(page.getByText('Tag:')).toBeVisible();
    await expect(rowButtons(page)).toHaveCount(2);

    // When
    await search.fill('ivy');

    // Then
    await expect(page.getByText('No plants match.')).toBeVisible();

    // When
    await page.getByRole('button', { name: 'Show all plants' }).click();

    // Then
    await expect(rowButtons(page)).toHaveCount(SAMPLE_PLANTS.length);
    await expect(search).toHaveValue('');
  });

  test('should filter by a tag chosen in the details', async ({ page }) => {
    // Given
    await openSamplePlants(page);
    await page.getByRole('button', { name: /^Bulbasaur's fern/ }).click();
    const dialog = details(page, "Bulbasaur's fern");

    // When
    await dialog.getByRole('button', { name: 'Show plants tagged Shade' }).click();

    // Then
    await expect(dialog).toBeHidden();
    await expect(rowButtons(page)).toHaveText(["Bulbasaur's fern3 days overdue"]);
  });

  for (const [time, at] of [
    ['day', MORNING],
    ['night', LATE_EVENING],
  ] as const) {
    test(`should have no accessibility or colour contrast violations with a tag filter by ${time}`, async ({
      page,
    }, testInfo) => {
      // Given
      await fixClock(page, at);
      await openSamplePlants(page);
      await page.getByRole('searchbox', { name: 'Search plants' }).fill('room');
      await page.getByRole('button', { name: 'Show plants tagged Living room' }).first().click();
      await expect(rowButtons(page)).toHaveCount(2);

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`plant filter by ${time}.png`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      });
    });
  }

  // Against the real API in one project only and one at a time, so no other test changes the
  // counts of due plants meanwhile.
  test.describe('due plants against the real API', () => {
    test.describe.configure({ mode: 'serial' });

    test('should water, undo and postpone plants on the Today board', async ({
      page,
      browser,
      baseURL,
    }, testInfo) => {
      test.skip(testInfo.project.name !== PROJECTS.iphone13Mini, 'Runs against the real API once');

      // Given
      const run = String(Date.now());
      const fern = `Fern ${run}`;
      const aloe = `Aloe ${run}`;
      const ivy = `Ivy ${run}`;
      await page.goto(PLANT_ASSISTANT_PATH);

      const ids = [
        await createOverduePlant(page, fern),
        await createOverduePlant(page, aloe),
        await createOverduePlant(page, ivy),
      ];

      await page.reload();
      await expect(plantRows(page).filter({ hasText: ivy })).toHaveCount(1);
      const dueBefore = await todayTabCount(page);

      const card = (name: string) =>
        todayBoard(page).getByRole('listitem').filter({ hasText: name });

      // When
      await tabBar(page)
        .getByRole('link', { name: /^Today/ })
        .click();

      await card(fern)
        .getByRole('button', { name: `Watered: ${fern}` })
        .click();

      // Then
      await expect(card(fern)).toHaveCount(0);
      await expect(page.getByText(`${fern} watered.`)).toBeVisible();

      // When
      await page.getByRole('button', { name: 'Undo' }).click();

      // Then
      await expect(card(fern)).toHaveCount(1);

      // When
      await card(fern)
        .getByRole('button', { name: `Watered: ${fern}` })
        .click();

      await expect(page.getByText(`${fern} watered.`)).toBeVisible();

      await card(aloe)
        .getByRole('button', { name: `Postpone: ${aloe}` })
        .click();

      const choice = page.getByRole('dialog', { name: `Postpone ${aloe}?` });
      await choice.getByRole('radio', { name: '2 days' }).check();

      // Then
      await expect(choice.getByRole('radio', { name: '2 days' })).toBeChecked();
      await expect(card(aloe)).toHaveCount(1);

      // When
      await choice.getByRole('button', { name: 'Postpone' }).click();

      // Then
      await expect(card(aloe)).toHaveCount(0);
      await tabBar(page).getByRole('link', { name: 'Plants' }).click();
      await expect.poll(() => todayTabCount(page)).toBe(dueBefore - 2);

      // Given: a second user whose board still shows the ivy
      const otherContext = await browser.newContext(definedProps({ baseURL }));
      const other = await otherContext.newPage();
      await signIn(other, E2E_SECOND_USER);
      await other.goto(`${PLANT_ASSISTANT_PATH}/today`);
      const otherCard = todayBoard(other).getByRole('listitem').filter({ hasText: ivy });
      await expect(otherCard).toHaveCount(1);

      // When
      await tabBar(page)
        .getByRole('link', { name: /^Today/ })
        .click();

      await card(ivy)
        .getByRole('button', { name: `Watered: ${ivy}` })
        .click();

      await expect(page.getByText(`${ivy} watered.`)).toBeVisible();
      await otherCard.getByRole('button', { name: `Watered: ${ivy}` }).click();

      // Then
      await expect(other.getByText(`Someone already took care of ${ivy}.`)).toBeVisible();
      await expect(otherCard).toHaveCount(0);

      await otherContext.close();
      await Promise.all(ids.map((id) => deletePlant(page, id)));
    });

    test('should show the plants due today on the home tile and count one less once watered', async ({
      page,
    }, testInfo) => {
      test.skip(testInfo.project.name !== PROJECTS.iphone13Mini, 'Runs against the real API once');

      // Given
      const name = `Weepinbell ${String(Date.now())}`;
      const id = await createOverduePlant(page, name);
      await page.goto('/');
      await expect(homeTile(page)).toBeVisible();
      const dueBefore = await homeTileCount(page);
      expect(dueBefore).toBeGreaterThanOrEqual(1);

      await testInfo.attach('home tile badge.png', {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      });

      // When
      await page.goto(`${PLANT_ASSISTANT_PATH}/today`);

      await todayBoard(page)
        .getByRole('listitem')
        .filter({ hasText: name })
        .getByRole('button', { name: `Watered: ${name}` })
        .click();

      await expect(page.getByText(`${name} watered.`)).toBeVisible();
      await page.goto('/');
      await expect(homeTile(page)).toBeVisible();

      // Then
      await expect.poll(() => homeTileCount(page)).toBe(dueBefore - 1);
      await deletePlant(page, id);
    });

    test('should show a plant watered today in the calendar', async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== PROJECTS.iphone13Mini, 'Runs against the real API once');

      // Given
      const name = `Skiploom ${String(Date.now())}`;
      const id = await createOverduePlant(page, name);
      await page.request.post(`${PLANTS_API}/${String(id)}/waterings`, { data: {} });

      // When
      await page.goto(`${PLANT_ASSISTANT_PATH}/calendar`);

      // Then
      await expect(
        page.getByRole('list', { name: 'Watered' }).getByRole('button', { name }),
      ).toBeVisible();

      await deletePlant(page, id);
    });
  });

  for (const [time, at] of [
    ['day', MORNING],
    ['night', LATE_EVENING],
  ] as const) {
    test(`should have no accessibility or colour contrast violations on the Today board by ${time}`, async ({
      page,
    }, testInfo) => {
      // Given
      await fixClock(page, at);
      await stubPlants(page, SAMPLE_PLANTS);
      await page.goto(`${PLANT_ASSISTANT_PATH}/today`);
      await expect(todayBoard(page).getByRole('listitem')).toHaveCount(2);

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`today board by ${time}.png`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      });
    });

    test(`should have no accessibility or colour contrast violations in the postpone choice by ${time}`, async ({
      page,
    }) => {
      // Given
      await fixClock(page, at);
      await stubPlants(page, SAMPLE_PLANTS);
      await page.goto(`${PLANT_ASSISTANT_PATH}/today`);
      await page.getByRole('button', { name: "Postpone: Bulbasaur's fern" }).click();
      const dialog = page.getByRole('dialog', { name: "Postpone Bulbasaur's fern?" });
      await dialog.getByRole('radio', { name: '2 days' }).check();
      await dialog.evaluate(finishAnimations);

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);
    });
  }

  test('should list the plants of a day under the grid and open one on a phone', async ({
    page,
  }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Desktops open plants from the grid');

    // Given
    await stubPlants(page, SAMPLE_PLANTS);
    await stubCalendar(page, SAMPLE_PLANTS);
    await page.goto(`${PLANT_ASSISTANT_PATH}/calendar`);
    await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 4 })).toHaveText('Friday, November 20');

    // When
    await page.getByRole('button', { name: /^Tuesday, November 24/ }).click();

    // Then
    await expect(page.getByRole('heading', { level: 4 })).toHaveText('Tuesday, November 24');

    // When
    await page.getByRole('button', { name: /^Friday, November 20/ }).click();

    await page
      .getByRole('heading', { level: 4 })
      .locator('..')
      .getByRole('button', { name: /^Bulbasaur's fern/ })
      .click();

    // Then
    await expect(page.getByRole('dialog').getByText('Every 14 days')).toBeVisible();
  });

  test('should open a plant from the grid and a whole day from more on desktop', async ({
    page,
  }, testInfo) => {
    test.skip(isPhone(testInfo), 'Phones list a day under the grid');

    // Given
    await stubPlants(page, SAMPLE_PLANTS);
    await stubCalendar(page, SAMPLE_PLANTS);
    await page.goto(`${PLANT_ASSISTANT_PATH}/calendar`);
    await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 4 })).toBeHidden();

    // When
    await page
      .getByRole('table')
      .getByRole('button', { name: /^Bulbasaur's fern ?, 3 days overdue/ })
      .click();

    // Then
    await expect(page.getByRole('dialog').getByText('Every 14 days')).toBeVisible();

    // When
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /^\+\d+ more ?, on Tuesday, November 24/ }).click();

    // Then
    const day = page.getByRole('dialog', { name: 'Tuesday, November 24' });
    await expect(day.getByRole('listitem')).toHaveCount(SAMPLE_PLANTS.length);
  });

  test('should list the plants watered on a past day and open one on a phone', async ({
    page,
  }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Desktops show the waterings in the grid');

    // Given
    await stubPlants(page, SAMPLE_PLANTS);
    await stubCalendar(page, SAMPLE_PLANTS);
    await page.goto(`${PLANT_ASSISTANT_PATH}/calendar`);
    await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();

    // When
    await page
      .getByRole('button', {
        name: `Tuesday, November 10, ${String(SAMPLE_PLANTS.length)} plants watered`,
      })
      .click();

    // Then
    await expect(page.getByRole('heading', { level: 4 })).toHaveText('Tuesday, November 10');
    const watered = page.getByRole('list', { name: 'Watered' });
    await expect(watered.getByRole('listitem')).toHaveCount(SAMPLE_PLANTS.length);

    // When
    await watered.getByRole('button', { name: "Bulbasaur's fern" }).click();

    // Then
    await expect(page.getByRole('dialog').getByText('Every 14 days')).toBeVisible();
  });

  test('should list the plants watered on a past day and open one on desktop', async ({
    page,
  }, testInfo) => {
    test.skip(isPhone(testInfo), 'Phones list a day under the grid');

    // Given
    await stubPlants(page, SAMPLE_PLANTS);
    await stubCalendar(page, SAMPLE_PLANTS);
    await page.goto(`${PLANT_ASSISTANT_PATH}/calendar`);
    await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();

    // When
    await page.getByRole('button', { name: /^Bulbasaur's fern ?, watered$/ }).click();

    // Then
    await expect(page.getByRole('dialog').getByText('Every 14 days')).toBeVisible();

    // When
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /^\+\d+ more ?, on Tuesday, November 10/ }).click();

    // Then
    const day = page.getByRole('dialog', { name: 'Tuesday, November 10' });

    await expect(day.getByRole('list', { name: 'Watered' }).getByRole('listitem')).toHaveCount(
      SAMPLE_PLANTS.length,
    );
  });

  test('should edge the names to water on desktop: due in blue, overdue in red, watered without an edge', async ({
    page,
  }, testInfo) => {
    test.skip(isPhone(testInfo), 'Phones list a day under the grid');

    // Given
    await stubPlants(page, SAMPLE_PLANTS);
    await stubCalendar(page, SAMPLE_PLANTS);

    // When
    await page.goto(`${PLANT_ASSISTANT_PATH}/calendar`);
    await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();

    // Then
    const edgeOf = (name: RegExp) =>
      page
        .getByRole('table')
        .getByRole('button', { name })
        .first()
        .evaluate((button) => {
          const style = getComputedStyle(button);
          return {
            width: style.borderLeftWidth,
            colour: style.borderLeftColor,
          };
        });

    const overdue = await edgeOf(/^Bulbasaur's fern ?, 3 days overdue/);
    const due = await edgeOf(/^Oddish's aloe ?, Today/);
    const watered = await edgeOf(/^Bulbasaur's fern ?, watered/);
    expect(overdue.colour).not.toBe(due.colour);
    expect([overdue.width, due.width, watered.width]).toEqual(['2px', '2px', '0px']);
  });

  // The grid's names and "+N more" stay small, so a six-week month fits one screen and each name
  // opens its plant in one click. Every other control keeps the 44 pt rule.
  test('should make every other control of the calendar at least 44 pt on desktop', async ({
    page,
  }, testInfo) => {
    test.skip(isPhone(testInfo), 'Phones have their own grid, checked below');

    // Given
    await stubPlants(page, SAMPLE_PLANTS);
    await stubCalendar(page, SAMPLE_PLANTS);

    // When
    await page.goto(`${PLANT_ASSISTANT_PATH}/calendar`);
    await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();

    // Then
    const small = await page.evaluate((min) => {
      const controls = document.querySelectorAll('main button, main a');
      return [...controls]
        .filter((element) => element.closest('table') === null)
        .map((element) => ({
          name: element.textContent.slice(0, 40),
          box: element.getBoundingClientRect(),
        }))
        .filter(({ box }) => box.width > 1 && box.height > 1)
        .filter(({ box }) => box.width < min || box.height < min)
        .map(({ name }) => name);
    }, MIN_TOUCH_TARGET);

    expect(small).toEqual([]);
  });

  test('should fit a six-week month on one 1440 by 800 screen on desktop', async ({
    page,
  }, testInfo) => {
    test.skip(isPhone(testInfo), 'Phones scroll the month and the day list');

    // Given
    await page.setViewportSize(DESKTOP_SCREEN);
    await stubPlants(page, SAMPLE_PLANTS);
    await stubCalendar(page, SAMPLE_PLANTS);

    // When
    await page.goto(`${PLANT_ASSISTANT_PATH}/calendar`);
    await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();

    // Then
    await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(6);

    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
      DESKTOP_SCREEN.height,
    );
  });

  test('should keep the month header in place between a six-week and a five-week month', async ({
    page,
  }, testInfo) => {
    test.skip(isPhone(testInfo), 'Checked on desktop, where the grid changes the page height most');

    // Given
    await page.setViewportSize(DESKTOP_SCREEN);
    await stubPlants(page, SAMPLE_PLANTS);
    await stubCalendar(page, SAMPLE_PLANTS);
    await page.goto(`${PLANT_ASSISTANT_PATH}/calendar`);
    await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();
    const next = page.getByRole('button', { name: 'Next month' });
    const firstRow = page.getByRole('table').locator('tbody tr').first();
    const before = await next.boundingBox();
    const rowBefore = await firstRow.boundingBox();

    // When
    await next.click();
    await expect(page.getByRole('heading', { name: 'December 2026' })).toBeVisible();
    await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(5);

    // Then
    expect(await next.boundingBox()).toEqual(before);
    expect((await firstRow.boundingBox())?.height).toBe(rowBefore?.height);
  });

  test('should grow the rows to fill a large screen and show more names a day on desktop', async ({
    page,
  }, testInfo) => {
    test.skip(isPhone(testInfo), 'Phones keep their own grid');

    // Given
    await page.setViewportSize(LARGE_SCREEN);
    await stubPlants(page, SAMPLE_PLANTS);
    await stubCalendar(page, SAMPLE_PLANTS);

    // When
    await page.goto(`${PLANT_ASSISTANT_PATH}/calendar`);
    await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();

    // Then
    const table = await page.getByRole('table').boundingBox();
    expect((table?.y ?? 0) + (table?.height ?? 0)).toBeGreaterThan(LARGE_SCREEN.height - 120);

    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
      LARGE_SCREEN.height,
    );

    const day = page
      .getByRole('table')
      .getByRole('cell')
      .filter({ hasText: 'Tuesday, November 24' });

    await expect(day.getByRole('listitem').filter({ visible: true })).toHaveCount(4);
    await expect(day.getByRole('button', { name: /^\+\d+ more/ })).toHaveText(/^\+1 more/);
  });

  test('should show every Saturday and Sunday in red, also those of the months around', async ({
    page,
  }) => {
    // Given
    await stubPlants(page, SAMPLE_PLANTS);
    await stubCalendar(page, SAMPLE_PLANTS);

    // When
    await page.goto(`${PLANT_ASSISTANT_PATH}/calendar`);
    await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();

    // Then
    const colourOf = (day: string) =>
      page
        .getByText(new RegExp(`^${day}(,|$)`))
        .filter({ visible: true })
        .first()
        .evaluate((label) => getComputedStyle(label.parentElement ?? label).color);

    const red = await colourOf('Saturday, November 21');
    expect(await colourOf('Sunday, November 1')).toBe(red);
    expect(await colourOf('Sunday, December 6')).toBe(red);
    expect(await colourOf('Friday, December 4')).not.toBe(red);
  });

  test('should dim the past days as square cells and keep the other days round on a phone', async ({
    page,
  }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Desktops dim the past days in a table with lines');

    // Given
    await stubPlants(page, SAMPLE_PLANTS);
    await stubCalendar(page, SAMPLE_PLANTS);

    // When
    await page.goto(`${PLANT_ASSISTANT_PATH}/calendar`);
    await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();

    // Then
    const radiusOf = (day: RegExp) =>
      page
        .getByRole('button', { name: day })
        .evaluate((button) => getComputedStyle(button).borderTopLeftRadius);

    expect(await radiusOf(/^Tuesday, November 10/)).toBe('0px');
    expect(await radiusOf(/^Tuesday, November 24/)).not.toBe('0px');
  });

  test('should fit seven 44 pt days across the calendar on a phone', async ({ page }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Desktops have room');

    // Given
    await stubPlants(page, SAMPLE_PLANTS);
    await stubCalendar(page, SAMPLE_PLANTS);

    // When
    await page.goto(`${PLANT_ASSISTANT_PATH}/calendar`);

    // Then
    const day = page.getByRole('button', { name: /^Tuesday, November 24/ });
    const box = await day.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
    const table = await page.getByRole('table').boundingBox();

    expect((table?.x ?? 0) + (table?.width ?? 0)).toBeLessThanOrEqual(
      page.viewportSize()?.width ?? 0,
    );
  });

  for (const [time, at] of [
    ['day', MORNING],
    ['night', LATE_EVENING],
  ] as const) {
    test(`should have no accessibility or colour contrast violations in the calendar by ${time}`, async ({
      page,
    }, testInfo) => {
      // Given
      await fixClock(page, at);
      await stubPlants(page, SAMPLE_PLANTS);
      await stubCalendar(page, SAMPLE_PLANTS);
      await page.goto(`${PLANT_ASSISTANT_PATH}/calendar`);
      await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`calendar by ${time}.png`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      });
    });
  }

  // Against the real API on every project, so each browser's decoding and resizing is used.
  test('should add a plant with a photo, show it and remove it', async ({ page }, testInfo) => {
    // Given
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const name = `Photo ${testInfo.project.name} ${String(Date.now())}`;
    const row = plantRows(page).filter({ hasText: name });
    await page.goto(PLANT_ASSISTANT_PATH);
    await page.getByRole('button', { name: 'Add plant' }).click();
    const form = page.getByRole('dialog', { name: 'Add a plant' });
    await form.getByLabel('Name').fill(name);
    await form.getByLabel('Summer').fill('7');
    await form.getByLabel('Winter').fill('14');

    // When
    await form.getByLabel('Choose photo').setInputFiles({
      name: 'generated.png',
      mimeType: 'image/png',
      buffer: await generatedImage(page, 2400, 1800),
    });

    // Then
    await expect(form.locator('img')).toHaveAttribute('src', /^data:image\/jpeg;base64,/);

    // When
    await form.getByRole('button', { name: 'Save' }).click();

    // Then
    await expect(form).toBeHidden();
    const thumbnail = row.locator('img');
    await expect(thumbnail).toHaveAttribute('src', /\/photo\?v=\d+$/);
    await thumbnail.scrollIntoViewIfNeeded();

    await expect
      .poll(() => thumbnail.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBe(1600);

    // When
    await row.getByRole('button', { name }).click();
    const details = page.getByRole('dialog', { name });

    // Then
    await expect
      .poll(() => details.locator('img').evaluate((image: HTMLImageElement) => image.naturalHeight))
      .toBe(1200);

    // When
    await details.getByRole('button', { name: 'Edit' }).click();
    const editForm = page.getByRole('dialog', { name: `Edit ${name}` });
    await editForm.getByRole('button', { name: 'Remove photo' }).click();
    await editForm.getByRole('button', { name: 'Save' }).click();

    // Then
    await expect(details.getByText('Every 14 days')).toBeVisible();
    await expect(details.locator('img')).toHaveCount(0);

    await details.getByRole('button', { name: 'Delete' }).click();

    await page
      .getByRole('dialog', { name: `Delete ${name}?` })
      .getByRole('button', { name: 'Delete' })
      .click();

    await expect(row).toHaveCount(0);
  });
});
