import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { E2E_ARCHIVED_USER, E2E_USER } from './fixtures.ts';
import {
  E2E_GREETING,
  fixClock,
  REMEMBERED_ACCOUNT_KEY,
  skipUnlessFailedLoginProject,
} from './session.ts';

const enterPassword = async (page: Page, password = E2E_USER.password) => {
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'I choose you!' }).click();
};

const signInWithForm = async (page: Page, password = E2E_USER.password) => {
  await page.getByRole('button', { name: E2E_USER.username }).click();
  await enterPassword(page, password);
};

const signOut = async (page: Page) => {
  await page.getByRole('button', { name: 'Your account' }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
};

const greeting = (page: Page) => page.getByRole('heading', { level: 1, name: E2E_GREETING });

const loginHeading = (page: Page) =>
  page.getByRole('heading', { level: 1, name: "Who's there, Trainer?" });

const welcomeBack = (page: Page) =>
  page.getByRole('heading', { level: 1, name: `Welcome back, ${E2E_USER.username}!` });

test.describe('login', () => {
  test.beforeEach(async ({ page }) => {
    await fixClock(page);
  });

  test('should send a visitor to the login page when nobody is signed in', async ({ page }) => {
    // When
    await page.goto('/');

    // Then
    await expect(page).toHaveURL(/\/login$/);
    await expect(loginHeading(page)).toBeVisible();
    await expect(page.getByRole('button', { name: E2E_USER.username })).toBeVisible();
    await expect(page.getByRole('button', { name: E2E_ARCHIVED_USER.username })).toHaveCount(0);
  });

  test('should greet the user on the home screen when the login is right', async ({ page }) => {
    // Given
    await page.goto('/login');

    // When
    await signInWithForm(page);

    // Then
    await expect(page).toHaveURL(/\/$/);
    await expect(greeting(page)).toBeVisible();
  });

  test('should stay signed in when the page is reloaded', async ({ page }) => {
    // Given
    await page.goto('/login');
    await signInWithForm(page);
    await expect(greeting(page)).toBeVisible();

    // When
    await page.reload();

    // Then
    await expect(greeting(page)).toBeVisible();
  });

  test('should sign out and keep the home screen behind the login', async ({ page }) => {
    // Given
    await page.goto('/login');
    await signInWithForm(page);
    await expect(greeting(page)).toBeVisible();

    // When
    await signOut(page);

    // Then
    await expect(welcomeBack(page)).toBeVisible();
    await page.goto('/');
    await expect(welcomeBack(page)).toBeVisible();
    expect((await page.request.get('/api/auth/me')).status()).toBe(401);
  });

  test('should welcome the user back and ask only for the password on the next sign-in', async ({
    page,
  }) => {
    // Given
    await page.goto('/login');
    await signInWithForm(page);
    await signOut(page);
    await expect(welcomeBack(page)).toBeVisible();

    // When
    await enterPassword(page);

    // Then
    await expect(greeting(page)).toBeVisible();
  });

  test('should show the picker again when the user switches Trainer', async ({ page }) => {
    // Given
    await page.goto('/login');
    await signInWithForm(page);
    await signOut(page);

    // When
    await page.getByRole('button', { name: `Not ${E2E_USER.username}? Switch Trainer` }).click();

    // Then
    await expect(loginHeading(page)).toBeVisible();
    await page.reload();
    await expect(loginHeading(page)).toBeVisible();
  });

  test('should open the requested screen after the login', async ({ page }) => {
    // Given
    await page.goto('/m/shopping-list');
    await expect(loginHeading(page)).toBeVisible();

    // When
    await signInWithForm(page);

    // Then
    await expect(page).toHaveURL(/\/m\/shopping-list$/);
  });

  test('should keep the session in an HttpOnly cookie and only the username in browser storage', async ({
    page,
    context,
  }) => {
    // Given
    await page.goto('/login');

    // When
    await signInWithForm(page);
    await expect(greeting(page)).toBeVisible();

    // Then
    const cookies = await context.cookies();
    expect(cookies).toEqual([expect.objectContaining({ name: 'hd_session', httpOnly: true })]);

    const stored = await page.evaluate(() => ({
      local: Object.keys(localStorage),
      session: sessionStorage.length,
    }));

    expect(stored).toEqual({ local: [REMEMBERED_ACCOUNT_KEY], session: 0 });

    expect(await page.evaluate((key) => localStorage.getItem(key), REMEMBERED_ACCOUNT_KEY)).toBe(
      E2E_USER.username,
    );
  });

  test('should say the password is wrong when it is wrong', async ({ page }, testInfo) => {
    skipUnlessFailedLoginProject(testInfo);

    // Given
    await page.goto('/login');

    // When
    await signInWithForm(page, 'not-the-password');

    // Then
    await expect(page.getByRole('alert')).toHaveText("That's not the right password. Try again.");
    await expect(page.getByLabel('Password')).toBeFocused();
    await expect(page.getByLabel('Password')).toHaveValue('');
  });
});
