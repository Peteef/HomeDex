import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page, TestInfo } from '@playwright/test';
import { E2E_USER } from './fixtures.ts';
import { stubAccountPartner, stubYourPartner } from './partners.ts';
import { fixClock, LATE_EVENING, MORNING, signIn } from './session.ts';

const MIN_TOUCH_TARGET = 44;
const SLOTS = [1, 2, 3];

const isPhone = (testInfo: TestInfo): boolean => testInfo.project.use.isMobile === true;

const profileButton = (page: Page) => page.getByRole('button', { name: 'Your account' });

const popup = (page: Page) => page.getByRole('dialog', { name: E2E_USER.username });

const picker = (page: Page) => page.getByRole('dialog', { name: 'Choose your partner' });

const spriteOf = (locator: Locator) => locator.locator('img[src^="/media/partners/"]');

const openHome = async (page: Page) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
};

const openPicker = async (page: Page) => {
  await profileButton(page).click();
  await popup(page).getByRole('button', { name: 'Choose your partner' }).click();
  await expect(picker(page)).toBeVisible();
};

const smallControlsIn = (locator: Locator) =>
  locator.evaluate((root, min) => {
    const controls = root.querySelectorAll('a, button, input, select, textarea');
    return [...controls]
      .map((element) => ({
        name: element.outerHTML.slice(0, 80),
        box: element.getBoundingClientRect(),
      }))
      .filter(({ box }) => box.width < min || box.height < min)
      .map(({ name }) => name);
  }, MIN_TOUCH_TARGET);

test.describe('profile', () => {
  test.beforeEach(async ({ page }) => {
    await fixClock(page);
    await signIn(page);
  });

  test.describe('with partner art', () => {
    test.beforeEach(async ({ page }) => {
      await stubYourPartner(page, SLOTS);
    });

    test('should pick a partner from the popup and show it on the button', async ({ page }) => {
      // Given
      await openHome(page);
      await openPicker(page);

      // When
      await picker(page).getByRole('button', { name: 'Partner 2' }).click();

      // Then
      await expect(picker(page)).toBeHidden();

      await expect(spriteOf(profileButton(page))).toHaveAttribute(
        'src',
        '/media/partners/partner-02.webp',
      );

      await expect(spriteOf(profileButton(page))).toBeVisible();
    });

    test('should clear the partner with No partner', async ({ page }) => {
      // Given
      await stubYourPartner(page, SLOTS, 2);
      await openHome(page);
      await expect(spriteOf(profileButton(page))).toBeVisible();
      await openPicker(page);

      // When
      await picker(page).getByRole('button', { name: 'No partner' }).click();

      // Then
      await expect(picker(page)).toBeHidden();
      await expect(spriteOf(profileButton(page))).toHaveCount(0);
      await expect(profileButton(page)).toHaveText('A');
    });

    test('should say so and stay open when the save fails', async ({ page }) => {
      // Given
      await page.route('**/api/partner', (route) =>
        route.request().method() === 'PUT' ? route.fulfill({ status: 500 }) : route.fallback(),
      );

      await openHome(page);
      await openPicker(page);

      // When
      await picker(page).getByRole('button', { name: 'Partner 3' }).click();

      // Then
      await expect(picker(page).getByRole('alert')).toHaveText(
        "Couldn't save your partner. Try again.",
      );

      await expect(picker(page)).toBeVisible();
    });

    test('should close the popup with Escape and give the focus back to the button', async ({
      page,
    }) => {
      // Given
      await openHome(page);
      await profileButton(page).focus();
      await page.keyboard.press('Enter');
      await expect(popup(page)).toBeVisible();
      await expect(profileButton(page)).toHaveAttribute('aria-expanded', 'true');

      // When
      await page.keyboard.press('Escape');

      // Then
      await expect(popup(page)).toBeHidden();
      await expect(profileButton(page)).toBeFocused();
      await expect(profileButton(page)).toHaveAttribute('aria-expanded', 'false');
    });

    test('should open the picker from the keyboard and give the focus back to the button', async ({
      page,
    }) => {
      // Given
      await openHome(page);
      await profileButton(page).focus();
      await page.keyboard.press('Enter');
      await popup(page).getByRole('button', { name: 'Choose your partner' }).focus();
      await page.keyboard.press('Enter');
      await expect(picker(page)).toBeVisible();

      // When
      await page.keyboard.press('Escape');

      // Then
      await expect(picker(page)).toBeHidden();
      await expect(popup(page)).toBeHidden();
      await expect(profileButton(page)).toBeFocused();
    });

    test('should close the popup with a click outside it', async ({ page }) => {
      // Given
      await openHome(page);
      await profileButton(page).click();
      await expect(popup(page)).toBeVisible();

      // When
      await page.mouse.click(5, 5);

      // Then
      await expect(popup(page)).toBeHidden();
    });

    test('should show the popup as a sheet on phones', async ({ page }, testInfo) => {
      test.skip(!isPhone(testInfo), 'Desktops show a panel under the button');

      // Given
      await openHome(page);

      // When
      await profileButton(page).click();

      // Then
      const viewport = page.viewportSize();

      const bottomOfPopup = async () => {
        const box = await popup(page).boundingBox();
        return Math.round((box?.y ?? 0) + (box?.height ?? 0));
      };

      await expect.poll(bottomOfPopup).toBe(viewport?.height);
      expect((await popup(page).boundingBox())?.width).toBe(viewport?.width);
    });

    test('should show the popup under the button on desktops', async ({ page }, testInfo) => {
      test.skip(isPhone(testInfo), 'Phones show a sheet');

      // Given
      await openHome(page);

      // When
      await profileButton(page).click();

      // Then
      const button = await profileButton(page).boundingBox();
      const box = await popup(page).boundingBox();
      expect(box?.y).toBeGreaterThan((button?.y ?? 0) + (button?.height ?? 0));

      expect(Math.round((box?.x ?? 0) + (box?.width ?? 0))).toBe(
        Math.round((button?.x ?? 0) + (button?.width ?? 0)),
      );
    });

    test('should make every control in the popup and the picker at least 44 pt large', async ({
      page,
    }) => {
      // Given
      await openHome(page);
      await profileButton(page).click();
      const popupControls = await smallControlsIn(popup(page));
      await popup(page).getByRole('button', { name: 'Choose your partner' }).click();

      // When
      const pickerControls = await smallControlsIn(picker(page));

      // Then
      expect(popupControls).toEqual([]);
      expect(pickerControls).toEqual([]);
    });

    for (const [time, at] of [
      ['day', MORNING],
      ['night', LATE_EVENING],
    ] as const) {
      test(`should have no accessibility violations in the popup and the picker by ${time}`, async ({
        page,
      }) => {
        // Given
        await fixClock(page, at);
        await stubYourPartner(page, SLOTS, 2);
        await openHome(page);
        await expect(spriteOf(profileButton(page))).toBeVisible();
        await profileButton(page).click();
        await expect(popup(page)).toBeVisible();
        const popupResults = await new AxeBuilder({ page }).analyze();
        await popup(page).getByRole('button', { name: 'Choose your partner' }).click();
        await expect(picker(page)).toBeVisible();

        // When
        const pickerResults = await new AxeBuilder({ page }).analyze();

        // Then
        expect(popupResults.violations).toEqual([]);
        expect(pickerResults.violations).toEqual([]);
      });
    }
  });

  test('should say there is no partner art yet and show your initial without art', async ({
    page,
  }) => {
    // Given
    await stubYourPartner(page, []);
    await openHome(page);

    // When
    await openPicker(page);

    // Then
    await expect(picker(page).getByText('No partner art yet.')).toBeVisible();
    await expect(profileButton(page)).toHaveText('A');
    await expect(spriteOf(profileButton(page))).toHaveCount(0);
  });
});

test.describe('partners at login', () => {
  test.beforeEach(async ({ page }) => {
    await fixClock(page);
  });

  test("should show an account's partner on its login tile and beside the password", async ({
    page,
  }) => {
    // Given
    await stubAccountPartner(page, E2E_USER.username, 2);
    await page.goto('/login');
    const tile = page.getByRole('button', { name: E2E_USER.username });
    await expect(spriteOf(tile)).toBeVisible();

    // When
    await tile.click();

    // Then
    await expect(
      page.getByRole('heading', { level: 1, name: `Hi, ${E2E_USER.username}!` }),
    ).toBeVisible();

    await expect(spriteOf(page.locator('main'))).toBeVisible();
  });

  for (const [time, at] of [
    ['day', MORNING],
    ['night', LATE_EVENING],
  ] as const) {
    test(`should have no accessibility violations on the login tiles with a partner by ${time}`, async ({
      page,
    }) => {
      // Given
      await fixClock(page, at);
      await stubAccountPartner(page, E2E_USER.username, 2);
      await page.goto('/login');
      await expect(spriteOf(page.getByRole('button', { name: E2E_USER.username }))).toBeVisible();

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);
    });
  }
});

test.describe('profile against the real API', () => {
  test.beforeEach(async ({ page }) => {
    await fixClock(page);
    await signIn(page);
  });

  test('should save No partner and close the picker', async ({ page }) => {
    // Given
    await openHome(page);
    await openPicker(page);

    const saved = page.waitForResponse(
      (response) =>
        response.url().endsWith('/api/partner') && response.request().method() === 'PUT',
    );

    // When
    await picker(page).getByRole('button', { name: 'No partner' }).click();

    // Then
    expect((await saved).status()).toBe(204);
    await expect(picker(page)).toBeHidden();
  });
});
