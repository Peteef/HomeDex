import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page, TestInfo } from '@playwright/test';
import { FIT_MONITOR_ENTRIES_PATH, FIT_MONITOR_PATH } from './fitMonitor.ts';
import { E2E_GREETING, fixClock, LATE_EVENING, MORNING, signIn } from './session.ts';

const isPhone = (testInfo: TestInfo): boolean => testInfo.project.use.isMobile === true;

const MIN_TOUCH_TARGET = 44;

const title = (page: Page) => page.getByRole('heading', { level: 1, name: 'Fit Monitor' });
const viewHeading = (page: Page) => page.getByRole('heading', { level: 2 });
const tabs = (page: Page) => page.getByRole('navigation', { name: 'Views' });
const tab = (page: Page, name: string) => tabs(page).getByRole('link', { name });

test.describe('fit monitor', () => {
  test.beforeEach(async ({ page }) => {
    await fixClock(page);
    await signIn(page);
  });

  test('should open the module from its tile', async ({ page }) => {
    // Given
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: E2E_GREETING })).toBeVisible();

    // When
    await page.getByRole('link', { name: /Fit Monitor/ }).click();

    // Then
    await expect(page).toHaveURL(FIT_MONITOR_PATH);
    await expect(title(page)).toBeVisible();
    await expect(viewHeading(page)).toHaveText(['Chart']);
  });

  test('should show only the tabs under the title on desktop', async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo), 'Phones show the tab bar');

    // When
    await page.goto(FIT_MONITOR_PATH);

    // Then
    await expect(tabs(page)).toHaveCount(1);
    await expect(tabs(page).getByRole('link')).toHaveText(['Chart', 'Entries']);
    const titleBox = await title(page).boundingBox();
    const tabsBox = await tabs(page).boundingBox();
    const viewport = page.viewportSize();
    expect(tabsBox?.y).toBeGreaterThanOrEqual((titleBox?.y ?? 0) + (titleBox?.height ?? 0));
    expect((tabsBox?.y ?? 0) + (tabsBox?.height ?? 0)).toBeLessThan((viewport?.height ?? 0) / 2);
  });

  test('should show only the tab bar at the bottom of the screen on a phone', async ({
    page,
  }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Desktops show the tabs under the title');

    // When
    await page.goto(FIT_MONITOR_PATH);

    // Then
    await expect(tabs(page)).toHaveCount(1);
    await expect(tabs(page).getByRole('link')).toHaveText(['Chart', 'Entries']);
    const barBox = await tabs(page).boundingBox();
    const viewport = page.viewportSize();
    expect(Math.round((barBox?.y ?? 0) + (barBox?.height ?? 0))).toBe(viewport?.height);
  });

  test('should switch tabs and show the tab in the address', async ({ page }) => {
    // Given
    await page.goto(FIT_MONITOR_PATH);
    await expect(viewHeading(page)).toHaveText(['Chart']);
    await expect(tab(page, 'Chart')).toHaveAttribute('aria-current', 'page');

    // When
    await tab(page, 'Entries').click();

    // Then
    await expect(page).toHaveURL(FIT_MONITOR_ENTRIES_PATH);
    await expect(viewHeading(page)).toHaveText(['Entries']);
    await expect(tab(page, 'Entries')).toHaveAttribute('aria-current', 'page');
  });

  test('should keep the tab when the page reloads', async ({ page }) => {
    // Given
    await page.goto(FIT_MONITOR_ENTRIES_PATH);
    await expect(viewHeading(page)).toHaveText(['Entries']);

    // When
    await page.reload();

    // Then
    await expect(page).toHaveURL(FIT_MONITOR_ENTRIES_PATH);
    await expect(viewHeading(page)).toHaveText(['Entries']);
    await expect(tab(page, 'Entries')).toHaveAttribute('aria-current', 'page');
  });

  test('should return to the previous tab when going back', async ({ page }) => {
    // Given
    await page.goto(FIT_MONITOR_PATH);
    await tab(page, 'Entries').click();
    await expect(viewHeading(page)).toHaveText(['Entries']);

    // When
    await page.goBack();

    // Then
    await expect(page).toHaveURL(FIT_MONITOR_PATH);
    await expect(viewHeading(page)).toHaveText(['Chart']);
    await expect(tab(page, 'Chart')).toHaveAttribute('aria-current', 'page');
  });

  test('should make every control at least 44 pt large', async ({ page }) => {
    // Given
    await page.goto(FIT_MONITOR_PATH);
    await expect(tabs(page).getByRole('link')).toHaveText(['Chart', 'Entries']);

    // When
    const small = await page.evaluate((min) => {
      const controls = document.querySelectorAll('a, button, input, select, textarea');
      return [...controls]
        .map((element) => ({
          name: element.outerHTML.slice(0, 80),
          box: element.getBoundingClientRect(),
        }))
        .filter(({ box }) => box.width > 1 && box.height > 1)
        .filter(({ box }) => box.width < min || box.height < min)
        .map(({ name }) => name);
    }, MIN_TOUCH_TARGET);

    // Then
    expect(small).toEqual([]);
  });

  for (const [time, at] of [
    ['day', MORNING],
    ['night', LATE_EVENING],
  ] as const) {
    for (const [view, path] of [
      ['Chart', FIT_MONITOR_PATH],
      ['Entries', FIT_MONITOR_ENTRIES_PATH],
    ] as const) {
      test(`should have no accessibility or colour contrast violations on ${view} by ${time}`, async ({
        page,
      }, testInfo) => {
        // Given
        await fixClock(page, at);
        await page.goto(path);
        await expect(viewHeading(page)).toHaveText([view]);

        // When
        const results = await new AxeBuilder({ page }).analyze();

        // Then
        expect(results.violations).toEqual([]);

        await testInfo.attach(`fit monitor ${view} by ${time}.png`, {
          body: await page.screenshot({ fullPage: true }),
          contentType: 'image/png',
        });
      });
    }
  }
});
