import fs from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page, TestInfo } from '@playwright/test';
import { E2E_LATE_USERS, E2E_SECOND_USER, E2E_USER, PROJECTS } from './fixtures.ts';
import {
  deleteEntry,
  FIT_MONITOR_ENTRIES_PATH,
  FIT_MONITOR_PATH,
  entryOnlyThisTestWrites,
  makeLateToWeighIn,
  PARTNER_SLOTS_ON_CHART,
  saveEntry,
  stubChart,
  stubChartForCards,
  stubChartWithPartners,
  stubDueReminder,
  stubEntries,
  stubMissingPlaceArt,
  stubNoWeights,
  stubOneUserChart,
  stubPlaceArt,
} from './fitMonitor.ts';
import { stubPartnerArt } from './partners.ts';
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
    test(`should have no accessibility or colour contrast violations on Chart by ${time}`, async ({
      page,
    }, testInfo) => {
      // Given
      await fixClock(page, at);
      await page.goto(FIT_MONITOR_PATH);
      await expect(viewHeading(page)).toHaveText(['Chart']);

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`fit monitor Chart by ${time}.png`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      });
    });
  }
});

const ADD_WEIGHT = 'Add weight';
const TAB_BAR_GAP = 16;
const REAL_API_PROJECTS: string[] = [PROJECTS.iphone13Mini, PROJECTS.desktopChrome];

const skipUnlessRealApiProject = (testInfo: TestInfo): void => {
  test.skip(
    !REAL_API_PROJECTS.includes(testInfo.project.name),
    'Runs against the real API once per device kind',
  );
};

const entriesTable = (page: Page) => page.getByRole('table');

const phoneList = (page: Page) =>
  page.getByRole('region', { name: /^(Entries|Wpisy)$/ }).getByRole('list');

const picker = (page: Page) => page.getByRole('combobox', { name: 'Whose entries' });
const addDialog = (page: Page) => page.getByRole('dialog', { name: 'Add weight' });
const editSheet = (page: Page) => page.getByRole('dialog', { name: 'Edit entry' });
const importDialog = (page: Page) => page.getByRole('dialog', { name: 'Import CSV' });
const IMPORT_CSV = 'Import CSV';
const EXPORT_CSV = 'Export CSV';

const SAMPLE_CSV_WITH_ERRORS = [
  'date,weight,note,calories',
  '2026-11-30,"113,5",Morning,2100',
  '2026-12-01,113.2,,2300',
  '2026-12-09,80,,',
  '2026-11-29,1270,,',
].join('\n');

const chooseCsv = async (page: Page, csv: string): Promise<void> => {
  await importDialog(page)
    .getByLabel('Choose a CSV file')
    .setInputFiles({ name: 'weights.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
};

const openImportPreview = async (page: Page): Promise<void> => {
  await page.getByRole('button', { name: IMPORT_CSV }).click();
  await chooseCsv(page, SAMPLE_CSV_WITH_ERRORS);
  await expect(importDialog(page).getByRole('status')).toBeVisible();
};

const IMPORT_STEPS = [
  {
    step: 'refused file',
    open: async (page: Page): Promise<void> => {
      await page.getByRole('button', { name: IMPORT_CSV }).click();
      await chooseCsv(page, `date,weight\n${'a'.repeat(1_048_576)}`);
      await expect(importDialog(page).getByRole('alert')).toBeVisible();
    },
  },
  { step: 'preview', open: openImportPreview },
  {
    step: 'result',
    open: async (page: Page): Promise<void> => {
      await openImportPreview(page);
      await importDialog(page).getByRole('button', { name: 'Import', exact: true }).click();
      await expect(importDialog(page).getByText('Added 1, replaced 0.')).toBeVisible();
    },
  },
];

const weightInputInEdit = (page: Page) =>
  entriesTable(page).getByRole('textbox', { name: /^Weight on/ });

const ANY_DECIMAL_MARK = '[.,]';
const ANY_SPACE = '\\s';

const weightText = (weight: string): RegExp =>
  new RegExp(`${weight.replace(/[.,]/, ANY_DECIMAL_MARK)}${ANY_SPACE}kg`);

const entryRow = (page: Page, testInfo: TestInfo, weight: string) =>
  isPhone(testInfo)
    ? phoneList(page)
        .getByRole('button')
        .filter({ hasText: weightText(weight) })
    : entriesTable(page)
        .getByRole('row')
        .filter({ hasText: weightText(weight) });

const smallControls = (page: Page) =>
  page.evaluate((min) => {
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

const COLOUR_ROUNDING = 1;
const RGBA_CHANNELS = 4;

const pixelsOfChangeAndToken = (page: Page, text: string, token: string) =>
  page
    .getByText(text, { exact: true })
    .locator('visible=true')
    .evaluate((element, tokenName) => {
      const pixelOf = (colour: string): number[] => {
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        const context = canvas.getContext('2d');

        if (context === null) {
          return [];
        }

        context.fillStyle = colour;
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data];
      };

      const tokenColour = getComputedStyle(document.documentElement).getPropertyValue(tokenName);

      return {
        change: pixelOf(getComputedStyle(element).color),
        expected: pixelOf(tokenColour),
      };
    }, token);

const openSampleEntries = async (page: Page): Promise<void> => {
  await stubEntries(page);
  await page.goto(FIT_MONITOR_ENTRIES_PATH);
  await expect(picker(page)).toBeVisible();
};

const addWeight = async (page: Page, date: string, weight: string): Promise<void> => {
  await page.getByRole('button', { name: ADD_WEIGHT }).first().click();
  const dialog = addDialog(page);
  await dialog.getByLabel('Date').fill(date);
  await dialog.getByRole('textbox', { name: 'Weight' }).fill(weight);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
};

test.describe('fit monitor entries', () => {
  test.beforeEach(async ({ page }) => {
    await fixClock(page);
    await signIn(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test('should list your entries newest first on a phone', async ({ page }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Desktops show a table');

    // When
    await openSampleEntries(page);

    // Then
    await expect(entriesTable(page)).toBeHidden();

    const rows = phoneList(page).getByRole('button');
    await expect(rows).toHaveCount(4);

    await expect(rows.nth(0)).toHaveAccessibleName(
      'Tue, Dec 8, 2026 112.4 kg After the run −0.4 kg',
    );

    await expect(rows.nth(1)).toHaveAccessibleName(/^Mon, Dec 7, 2026 112\.8 kg\s+\+0\.8 kg$/);
    await expect(rows.nth(2)).toHaveAccessibleName(/^Sat, Dec 5, 2026 112\.0 kg Late dinner/);
    await expect(rows.nth(3)).toHaveAccessibleName(/^Tue, Dec 1, 2026 113\.2 kg\s+—$/);
  });

  test('should show your entries newest first in a table on desktop', async ({
    page,
  }, testInfo) => {
    test.skip(isPhone(testInfo), 'Phones show a list');

    // When
    await openSampleEntries(page);

    // Then
    await expect(phoneList(page)).toBeHidden();

    await expect(entriesTable(page).getByRole('rowheader')).toHaveText([
      'Tue, Dec 8, 2026',
      'Mon, Dec 7, 2026',
      'Sat, Dec 5, 2026',
      'Tue, Dec 1, 2026',
    ]);

    await expect(
      entriesTable(page).getByRole('button', { name: /^Delete the entry of/ }),
    ).toHaveCount(4);
  });

  test("should show another user's entries read-only", async ({ page }) => {
    // Given
    await openSampleEntries(page);

    // When
    await picker(page).selectOption({ label: E2E_SECOND_USER.username });

    // Then
    const region = page.getByRole('region', { name: 'Entries' });
    await expect(region.getByText('Morning').locator('visible=true')).toBeVisible();
    await expect(region.getByRole('button')).toHaveCount(0);
    await expect(region.getByRole('textbox')).toHaveCount(0);
  });

  test('should show a large loss in green, a large gain in red and no change in the neutral colour', async ({
    page,
  }) => {
    // Given
    await openSampleEntries(page);

    // When
    await picker(page).selectOption({ label: E2E_SECOND_USER.username });

    // Then
    for (const [text, token] of [
      ['−2.7 kg', '--color-dex-green-text'],
      ['+2.4 kg', '--color-dex-red-text'],
      ['—', '--color-dex-ink-muted'],
    ] as const) {
      const { change, expected } = await pixelsOfChangeAndToken(page, text, token);
      expect(change).toHaveLength(RGBA_CHANNELS);

      const differences = change.map((channel, index) =>
        Math.abs(channel - (expected[index] ?? 0)),
      );

      expect(Math.max(...differences)).toBeLessThanOrEqual(COLOUR_ROUNDING);
    }
  });

  test('should show the undo notice above the tab bar on a phone', async ({ page }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Desktops have no tab bar');

    // Given
    await openSampleEntries(page);
    await phoneList(page).getByRole('button').first().click();

    // When
    await editSheet(page).getByRole('button', { name: 'Delete' }).click();

    // Then
    const notice = page.getByText('Entry of Tue, Dec 8, 2026 deleted.');
    await expect(notice).toBeVisible();
    const noticeBox = await notice.locator('..').boundingBox();
    const barBox = await tabs(page).boundingBox();

    expect((noticeBox?.y ?? 0) + (noticeBox?.height ?? 0)).toBeLessThanOrEqual(
      (barBox?.y ?? 0) - TAB_BAR_GAP,
    );
  });

  test('should download your entries oldest first as a CSV file', async ({ page }) => {
    // Given
    await openSampleEntries(page);
    const download = page.waitForEvent('download');

    // When
    await page.getByRole('button', { name: EXPORT_CSV }).click();

    // Then
    const file = await download;
    expect(file.suggestedFilename()).toBe(`fit-monitor-${E2E_USER.username}-2026-12-08.csv`);
    const lines = (await fs.readFile(await file.path(), 'utf8')).split('\r\n');

    expect(lines.slice(0, 3)).toEqual([
      '\uFEFFdate,weight,note',
      '2026-12-01,113.2,',
      '2026-12-05,112.0,"Late dinner with friends, then a long walk home through the park in the rain"',
    ]);
  });

  test("should offer no import or export on another user's entries", async ({ page }) => {
    // Given
    await openSampleEntries(page);
    await expect(page.getByRole('button', { name: IMPORT_CSV })).toBeVisible();

    // When
    await picker(page).selectOption({ label: E2E_SECOND_USER.username });

    // Then
    await expect(page.getByText('Morning').locator('visible=true')).toBeVisible();
    await expect(page.getByRole('button', { name: IMPORT_CSV })).toHaveCount(0);
    await expect(page.getByRole('button', { name: EXPORT_CSV })).toHaveCount(0);
  });

  test('should preview a CSV file with its errors', async ({ page }) => {
    // Given
    await openSampleEntries(page);

    // When
    await openImportPreview(page);

    // Then
    const dialog = importDialog(page);

    await expect(dialog.getByRole('status')).toHaveText('1 new, 1 unchanged, 2 rows have errors');

    await expect(dialog.getByRole('listitem')).toHaveText([
      'Row 4: the date is after today',
      'Row 5: the weight is out of range (20 to 300 kg)',
    ]);
  });

  test('should refuse a file over 1 MB before the preview', async ({ page }) => {
    // Given
    await openSampleEntries(page);
    await page.getByRole('button', { name: IMPORT_CSV }).click();

    // When
    await chooseCsv(page, `date,weight\n${'a'.repeat(1_048_576)}`);

    // Then
    await expect(importDialog(page).getByRole('alert')).toHaveText('The file is larger than 1 MB.');

    await expect(importDialog(page).getByRole('status')).toHaveCount(0);
  });

  test('should make every control in the import dialog at least 44 pt large', async ({ page }) => {
    // Given
    await openSampleEntries(page);
    await page.getByRole('button', { name: IMPORT_CSV }).click();
    const onFileStep = await smallControls(page);

    // When
    await chooseCsv(page, SAMPLE_CSV_WITH_ERRORS);
    await expect(importDialog(page).getByRole('status')).toBeVisible();
    const onPreview = await smallControls(page);

    // Then
    expect([...onFileStep, ...onPreview]).toEqual([]);
  });

  test('should make every control on Entries at least 44 pt large', async ({ page }, testInfo) => {
    // Given
    await openSampleEntries(page);

    // When
    const onPage = await smallControls(page);

    if (isPhone(testInfo)) {
      await phoneList(page).getByRole('button').first().click();
      await expect(editSheet(page)).toBeVisible();
    } else {
      await entriesTable(page)
        .getByRole('button', { name: /^Weight on Tue, Dec 8, 2026/ })
        .click();

      await expect(
        entriesTable(page).getByRole('textbox', { name: 'Weight on Tue, Dec 8, 2026' }),
      ).toBeFocused();
    }

    const whileEditing = await smallControls(page);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: ADD_WEIGHT }).click();
    await expect(addDialog(page)).toBeVisible();
    const inDialog = await smallControls(page);

    // Then
    expect([...onPage, ...whileEditing, ...inDialog]).toEqual([]);
  });

  for (const [time, at] of [
    ['day', MORNING],
    ['night', LATE_EVENING],
  ] as const) {
    test(`should have no accessibility or colour contrast violations in your entries by ${time}`, async ({
      page,
    }, testInfo) => {
      // Given
      await fixClock(page, at);
      await openSampleEntries(page);

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`your entries by ${time}.png`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      });
    });

    test(`should have no accessibility or colour contrast violations in another user's entries by ${time}`, async ({
      page,
    }, testInfo) => {
      // Given
      await fixClock(page, at);
      await openSampleEntries(page);
      await picker(page).selectOption({ label: E2E_SECOND_USER.username });
      await expect(page.getByText('Morning').locator('visible=true')).toBeVisible();

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`another user's entries by ${time}.png`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      });
    });

    for (const { step, open } of IMPORT_STEPS) {
      test(`should have no accessibility or colour contrast violations in the import dialog's ${step} by ${time}`, async ({
        page,
      }, testInfo) => {
        // Given
        await fixClock(page, at);
        await openSampleEntries(page);
        await open(page);

        // When
        const results = await new AxeBuilder({ page }).analyze();

        // Then
        expect(results.violations).toEqual([]);

        await testInfo.attach(`import dialog's ${step} by ${time}.png`, {
          body: await page.screenshot(),
          contentType: 'image/png',
        });
      });
    }

    test(`should have no accessibility or colour contrast violations in the add dialog by ${time}`, async ({
      page,
    }, testInfo) => {
      // Given
      await fixClock(page, at);
      await openSampleEntries(page);
      await page.getByRole('button', { name: ADD_WEIGHT }).click();
      const dialog = addDialog(page);
      await dialog.getByLabel('Date').fill('2026-12-07');
      await dialog.getByRole('button', { name: 'Save' }).click();
      await expect(dialog.getByText('Enter a weight such as 72.5.')).toBeVisible();
      await expect(dialog.getByText(/^You already have 112\.8 kg/)).toBeVisible();

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`add dialog by ${time}.png`, {
        body: await page.screenshot(),
        contentType: 'image/png',
      });
    });

    test(`should have no accessibility or colour contrast violations in the edit sheet by ${time}`, async ({
      page,
    }, testInfo) => {
      test.skip(!isPhone(testInfo), 'Desktops edit in the table');

      // Given
      await fixClock(page, at);
      await openSampleEntries(page);
      await phoneList(page).getByRole('button').first().click();
      const sheet = editSheet(page);
      await sheet.getByRole('textbox', { name: 'Weight' }).fill('1000');
      await sheet.getByRole('button', { name: 'Save' }).click();
      await expect(sheet.getByText('Enter a weight from 20 to 300 kg.')).toBeVisible();

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`edit sheet by ${time}.png`, {
        body: await page.screenshot(),
        contentType: 'image/png',
      });
    });

    test(`should have no accessibility or colour contrast violations while editing a cell by ${time}`, async ({
      page,
    }, testInfo) => {
      test.skip(isPhone(testInfo), 'Phones edit in a sheet');

      // Given
      await fixClock(page, at);
      await openSampleEntries(page);

      await entriesTable(page)
        .getByRole('button', { name: /^Weight on Tue, Dec 8, 2026/ })
        .click();

      const input = entriesTable(page).getByRole('textbox', { name: 'Weight on Tue, Dec 8, 2026' });
      await input.fill('1000');
      await input.press('Enter');
      await expect(entriesTable(page).getByText('Enter a weight from 20 to 300 kg.')).toBeVisible();

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`cell editing by ${time}.png`, {
        body: await page.screenshot(),
        contentType: 'image/png',
      });
    });
  }

  test.describe('fit monitor against the real API, shared by every project at once', () => {
    test.describe.configure({ mode: 'serial' });

    test('should add a weight', async ({ page }, testInfo) => {
      skipUnlessRealApiProject(testInfo);
      // Given
      const owned = entryOnlyThisTestWrites(testInfo.project.name, 1);
      await deleteEntry(page, owned.date);
      await page.goto(FIT_MONITOR_ENTRIES_PATH);

      // When
      await addWeight(page, owned.date, owned.weight);

      // Then
      await expect(entryRow(page, testInfo, owned.weight)).toHaveCount(1);
      await page.reload();
      await expect(entryRow(page, testInfo, owned.weight)).toHaveCount(1);

      await deleteEntry(page, owned.date);
    });

    test('should replace the weight of a date that has one', async ({ page }, testInfo) => {
      skipUnlessRealApiProject(testInfo);
      // Given
      const owned = entryOnlyThisTestWrites(testInfo.project.name, 2);
      await saveEntry(page, owned.date, Number(owned.weight));
      await page.goto(FIT_MONITOR_ENTRIES_PATH);
      await page.getByRole('button', { name: ADD_WEIGHT }).first().click();
      const dialog = addDialog(page);

      // When
      await dialog.getByLabel('Date').fill(owned.date);

      // Then
      await expect(dialog.getByRole('status')).toHaveText(
        `You already have ${owned.weight} kg on this date. Saving replaces it.`,
      );

      // When
      await dialog.getByRole('textbox', { name: 'Weight' }).fill(owned.otherWeight);
      await dialog.getByRole('button', { name: 'Save' }).click();

      // Then
      await expect(entryRow(page, testInfo, owned.otherWeight)).toHaveCount(1);
      await expect(entryRow(page, testInfo, owned.weight)).toHaveCount(0);

      await deleteEntry(page, owned.date);
    });

    test('should edit the weight in its cell on desktop', async ({ page }, testInfo) => {
      skipUnlessRealApiProject(testInfo);
      test.skip(isPhone(testInfo), 'Phones edit in a sheet');

      // Given
      const owned = entryOnlyThisTestWrites(testInfo.project.name, 3);
      await saveEntry(page, owned.date, Number(owned.weight));
      await page.goto(FIT_MONITOR_ENTRIES_PATH);
      const row = entryRow(page, testInfo, owned.weight);
      await row.getByRole('button', { name: /^Weight on/ }).click();

      // When
      await weightInputInEdit(page).fill(owned.otherWeight);

      await page.keyboard.press('Enter');

      // Then
      await expect(entryRow(page, testInfo, owned.otherWeight)).toHaveCount(1);
      await page.reload();
      await expect(entryRow(page, testInfo, owned.otherWeight)).toHaveCount(1);

      await deleteEntry(page, owned.date);
    });

    test('should edit the note in its cell and keep it when leaving the cell', async ({
      page,
    }, testInfo) => {
      skipUnlessRealApiProject(testInfo);
      test.skip(isPhone(testInfo), 'Phones edit in a sheet');

      // Given
      const owned = entryOnlyThisTestWrites(testInfo.project.name, 4);
      await saveEntry(page, owned.date, Number(owned.weight));
      await page.goto(FIT_MONITOR_ENTRIES_PATH);
      const row = entryRow(page, testInfo, owned.weight);
      await row.getByRole('button', { name: /^Note on/ }).click();

      // When
      await row.getByRole('textbox', { name: /^Note on/ }).fill('Rest day');
      await picker(page).focus();

      // Then
      await expect(row.getByRole('button', { name: /^Note on/ })).toContainText('Rest day');

      await deleteEntry(page, owned.date);
    });

    test('should edit an entry in the sheet on a phone', async ({ page }, testInfo) => {
      skipUnlessRealApiProject(testInfo);
      test.skip(!isPhone(testInfo), 'Desktops edit in the table');

      // Given
      const owned = entryOnlyThisTestWrites(testInfo.project.name, 3);
      await saveEntry(page, owned.date, Number(owned.weight));
      await page.goto(FIT_MONITOR_ENTRIES_PATH);
      await entryRow(page, testInfo, owned.weight).click();
      const sheet = editSheet(page);

      // When
      await sheet.getByRole('textbox', { name: 'Weight' }).fill(owned.otherWeight);
      await sheet.getByRole('textbox', { name: 'Note (optional)' }).fill('Rest day');
      await sheet.getByRole('button', { name: 'Save' }).click();

      // Then
      await expect(sheet).toBeHidden();
      await expect(entryRow(page, testInfo, owned.otherWeight)).toContainText('Rest day');
      await page.reload();
      await expect(entryRow(page, testInfo, owned.otherWeight)).toContainText('Rest day');

      await deleteEntry(page, owned.date);
    });

    test('should delete an entry and undo it', async ({ page }, testInfo) => {
      skipUnlessRealApiProject(testInfo);
      // Given
      const owned = entryOnlyThisTestWrites(testInfo.project.name, 5);
      await saveEntry(page, owned.date, Number(owned.weight));
      await page.goto(FIT_MONITOR_ENTRIES_PATH);
      const row = entryRow(page, testInfo, owned.weight);
      await expect(row).toHaveCount(1);

      // When
      if (isPhone(testInfo)) {
        await row.click();
        await editSheet(page).getByRole('button', { name: 'Delete' }).click();
      } else {
        await row.getByRole('button', { name: /^Delete the entry of/ }).click();
      }

      // Then
      await expect(row).toHaveCount(0);
      await expect(page.getByText(/^Entry of .* deleted\.$/)).toBeVisible();

      // When
      await page.getByRole('button', { name: 'Undo' }).click();

      // Then
      await expect(row).toHaveCount(1);
      await page.reload();
      await expect(row).toHaveCount(1);

      await deleteEntry(page, owned.date);
    });

    test('should import a CSV file after its preview', async ({ page }, testInfo) => {
      skipUnlessRealApiProject(testInfo);
      // Given
      const added = entryOnlyThisTestWrites(testInfo.project.name, 7);
      const replaced = entryOnlyThisTestWrites(testInfo.project.name, 8);
      await deleteEntry(page, added.date);
      await saveEntry(page, replaced.date, Number(replaced.weight));
      await page.goto(FIT_MONITOR_ENTRIES_PATH);
      await page.getByRole('button', { name: IMPORT_CSV }).click();

      // When
      await chooseCsv(
        page,
        [
          'date,weight,note',
          `${added.date},${added.weight},Imported`,
          `${replaced.date},"${replaced.otherWeight.replace('.', ',')}",`,
          '2099-01-01,80,',
          `${added.date},${added.otherWeight},`,
        ].join('\n'),
      );

      // Then
      const dialog = importDialog(page);

      await expect(dialog.getByRole('status')).toHaveText(
        '1 new, 1 replaces an existing entry, 2 rows have errors',
      );

      await expect(dialog.getByRole('listitem')).toHaveText([
        'Row 4: the date is after today',
        'Row 5: the date is already in an earlier row',
      ]);

      // When
      await dialog.getByRole('button', { name: 'Import', exact: true }).click();

      // Then
      await expect(dialog.getByRole('status')).toHaveText('Added 1, replaced 1.');
      await dialog.getByRole('button', { name: 'Close' }).last().click();
      await expect(dialog).toBeHidden();
      await expect(entryRow(page, testInfo, added.weight)).toContainText('Imported');
      await expect(entryRow(page, testInfo, replaced.otherWeight)).toHaveCount(1);
      await expect(entryRow(page, testInfo, replaced.weight)).toHaveCount(0);

      await deleteEntry(page, added.date);
      await deleteEntry(page, replaced.date);
    });

    test.describe('in Polish', () => {
      test.use({ locale: 'pl-PL' });

      test('should accept a comma decimal', async ({ page }, testInfo) => {
        skipUnlessRealApiProject(testInfo);
        // Given
        const owned = entryOnlyThisTestWrites(testInfo.project.name, 6);
        const polishWeight = owned.weight.replace('.', ',');
        await deleteEntry(page, owned.date);
        await page.goto(FIT_MONITOR_ENTRIES_PATH);

        // When
        await page.getByRole('button', { name: 'Dodaj wagę' }).first().click();
        const dialog = page.getByRole('dialog', { name: 'Dodaj wagę' });
        await dialog.getByLabel('Data').fill(owned.date);
        await dialog.getByRole('textbox', { name: 'Waga' }).fill(polishWeight);
        await dialog.getByRole('button', { name: 'Zapisz' }).click();

        // Then
        await expect(dialog).toBeHidden();
        const row = entryRow(page, testInfo, polishWeight);
        await expect(row).toContainText(polishWeight);
        await expect(row).not.toContainText(owned.weight);

        await deleteEntry(page, owned.date);
      });
    });
  });
});

const periodButton = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Period' }).getByRole('button', { name, exact: true });

const trendSwitch = (page: Page) => page.getByRole('checkbox', { name: 'Trend' });
const trendSwitchLabel = (page: Page) => page.locator('label').filter({ has: trendSwitch(page) });
const chart = (page: Page) => page.getByRole('application', { name: /^(Weights of|Wagi:)/ });

const weightLines = (page: Page) =>
  chart(page).locator('.recharts-line-curve:not([stroke-dasharray])');

const trendLines = (page: Page) => chart(page).locator('.recharts-line-curve[stroke-dasharray]');

const weightAxisLabels = (page: Page) =>
  chart(page).locator('.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value');

const tooltip = (page: Page) => page.locator('.recharts-tooltip-wrapper');

const openSampleChart = async (page: Page): Promise<void> => {
  await stubEntries(page);
  await stubChart(page);
  await page.goto(FIT_MONITOR_PATH);
  await expect(weightLines(page)).toHaveCount(3);
};

const middleOf = (control: Locator): Promise<number> =>
  control.evaluate((element) => {
    const { top, height } = element.getBoundingClientRect();
    return Math.round(top + height / 2);
  });

const controlRows = async (page: Page) => ({
  periods: await middleOf(page.getByRole('group', { name: 'Period' })),
  trend: await middleOf(trendSwitchLabel(page)),
  addWeight: await middleOf(page.getByRole('button', { name: ADD_WEIGHT })),
});

interface Span {
  left: number;
  right: number;
}

const spansOf = (elements: Locator): Promise<Span[]> =>
  elements.evaluateAll((all) =>
    all.map((element) => {
      const { left, right } = element.getBoundingClientRect();

      return {
        left,
        right,
      };
    }),
  );

const timeLabels = (page: Page) =>
  chart(page).locator('.recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value');

const expectReadableTimeLabels = async (page: Page): Promise<void> => {
  const [whole] = await spansOf(chart(page));
  const labels = await spansOf(timeLabels(page));

  expect(labels.length).toBeGreaterThanOrEqual(3);
  expect(labels.at(0)?.left).toBeGreaterThanOrEqual(whole?.left ?? NaN);
  expect(labels.at(-1)?.right).toBeLessThanOrEqual(whole?.right ?? NaN);

  for (const [index, label] of labels.slice(1).entries()) {
    expect(label.left).toBeGreaterThan(labels[index]?.right ?? NaN);
  }
};

const gapsBetweenTimeLabels = async (page: Page): Promise<number[]> => {
  const middles = (await spansOf(timeLabels(page))).map(({ left, right }) => (left + right) / 2);
  return middles.slice(1).map((middle, index) => middle - (middles[index] ?? NaN));
};

const TEN_YEARS = { key: 'All', from: '2016-12-08', to: '2026-12-08' };

const gapsBetweenMonthLabels = async (page: Page, locale: string): Promise<number[]> => {
  const monthFormat = new Intl.DateTimeFormat(locale, {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const monthsOfTenYears = Array.from({ length: 120 }, (_, index) =>
    monthFormat.format(Date.UTC(2017, index)),
  );

  const texts = await timeLabels(page).allTextContents();
  const months = texts.map((text) => monthsOfTenYears.indexOf(text));
  return months.slice(1).map((month, index) => month - (months[index] ?? NaN));
};

const CHART_RIGHT_MARGIN = 24;

const pointAtTheLastDate = async (page: Page, testInfo: TestInfo): Promise<void> => {
  const position = await chart(page).evaluate((svg, rightMargin) => {
    const { width, height } = svg.getBoundingClientRect();
    return {
      x: width - rightMargin - 1,
      y: height / 2,
    };
  }, CHART_RIGHT_MARGIN);

  if (isPhone(testInfo)) {
    await chart(page).tap({ position });
  } else {
    await chart(page).hover({ position });
  }
};

test.describe('fit monitor chart', () => {
  test.beforeEach(async ({ page }) => {
    await fixClock(page);
    await signIn(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test("should draw everyone's weights and trends on 3M", async ({ page }) => {
    // When
    await openSampleChart(page);

    // Then
    await expect(periodButton(page, '3M')).toHaveAttribute('aria-pressed', 'true');
    await expect(trendSwitch(page)).toBeChecked();
    await expect(weightLines(page)).toHaveCount(3);
    await expect(trendLines(page)).toHaveCount(3);

    await expect(weightAxisLabels(page)).toHaveText(['60', '80', '100', '120']);

    await expect(page.getByRole('list', { name: 'Legend' }).getByRole('listitem')).toHaveText([
      'Alex',
      'Sam',
      'Kim',
    ]);

    await expect(
      page.getByRole('application', {
        name: 'Weights of Alex, Sam, and Kim, Sep 8\u2009–\u2009Dec 8, 2026. The Entries tab lists every value.',
      }),
    ).toBeVisible();
  });

  for (const [time, at, weightColour, trendColour] of [
    ['day', MORNING, 'rgb(193, 21, 64)', 'color(srgb 0.462745 0.105882 0.172549)'],
    ['night', LATE_EVENING, 'rgb(242, 140, 140)', 'color(srgb 0.956863 0.739216 0.705882)'],
  ] as const) {
    test(`should draw the first user's weights in their colour and the trend in it mixed with the text colour by ${time}`, async ({
      page,
    }) => {
      // Given
      await fixClock(page, at);

      // When
      await openSampleChart(page);

      // Then
      await expect(weightLines(page).first()).toHaveCSS('stroke', weightColour);
      await expect(trendLines(page).first()).toHaveCSS('stroke', trendColour);
    });
  }

  test('should show every control above the chart in one row on desktop', async ({
    page,
  }, testInfo) => {
    test.skip(isPhone(testInfo), 'Phones show two rows');

    // When
    await openSampleChart(page);

    // Then
    const { periods, trend, addWeight } = await controlRows(page);
    expect(trend).toBe(periods);
    expect(addWeight).toBe(periods);
  });

  test('should show the periods above the trend switch and Add weight on a phone', async ({
    page,
  }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Desktops show one row');

    // When
    await openSampleChart(page);

    // Then
    const { periods, trend, addWeight } = await controlRows(page);
    expect(trend).toBeGreaterThan(periods);
    expect(addWeight).toBe(trend);
  });

  test('should show the legend names next to each other', async ({ page }) => {
    // When
    await openSampleChart(page);

    // Then
    const names = page.getByRole('list', { name: 'Legend' }).getByRole('listitem');
    const rows = await Promise.all((await names.all()).map(middleOf));
    expect(rows).toHaveLength(3);
    expect(new Set(rows).size).toBe(1);
  });

  for (const { locale, year } of [
    { locale: 'en-US', year: '1Y' },
    { locale: 'pl-PL', year: '1R' },
  ]) {
    test.describe(`in ${locale}`, () => {
      test.use({ locale });

      test('should space the days evenly on 3M without overlap or cut labels', async ({ page }) => {
        // When
        await openSampleChart(page);

        // Then
        await expect(async () => {
          await expectReadableTimeLabels(page);
          const gaps = await gapsBetweenTimeLabels(page);
          expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(1);
        }).toPass();
      });

      test('should label months on 1Y without overlap or cut labels', async ({ page }) => {
        // Given
        await openSampleChart(page);

        // When
        await page.getByRole('button', { name: year, exact: true }).click();

        // Then
        await expect(timeLabels(page).last()).toHaveText(/2026$/);

        await expect(async () => {
          await expectReadableTimeLabels(page);
        }).toPass();
      });

      test('should leave the same number of months between the labels of ten years', async ({
        page,
      }) => {
        // Given
        await stubEntries(page);
        await stubOneUserChart(page, TEN_YEARS);

        // When
        await page.goto(FIT_MONITOR_PATH);

        // Then
        await expect(timeLabels(page).last()).toHaveText(/2026$/);

        await expect(async () => {
          await expectReadableTimeLabels(page);
          const gaps = new Set(await gapsBetweenMonthLabels(page, locale));
          expect(gaps.size).toBe(1);
          expect(Math.min(...gaps)).toBeGreaterThan(0);
        }).toPass();
      });

      test('should not cut the first label of a year that starts with a month', async ({
        page,
      }) => {
        // Given
        await stubEntries(page);
        await stubOneUserChart(page, { key: '1Y', from: '2025-12-01', to: '2026-12-01' });

        // When
        await page.goto(FIT_MONITOR_PATH);

        // Then
        await expect(timeLabels(page).first()).toHaveText(/2025$/);

        await expect(async () => {
          await expectReadableTimeLabels(page);
        }).toPass();
      });
    });
  }

  test('should hide the trend lines when the trend is turned off', async ({ page }) => {
    // Given
    await openSampleChart(page);

    // When
    await trendSwitchLabel(page).click();

    // Then
    await expect(trendSwitch(page)).not.toBeChecked();
    await expect(trendLines(page)).toHaveCount(0);
    await expect(weightLines(page)).toHaveCount(3);
  });

  test('should load the chosen period', async ({ page }) => {
    // Given
    await openSampleChart(page);

    // When
    await periodButton(page, '1M').click();

    // Then
    await expect(page.getByText('No weights in this period.')).toBeVisible();
    await expect(periodButton(page, '1M')).toHaveAttribute('aria-pressed', 'true');

    // When
    await periodButton(page, '1Y').click();

    // Then
    await expect(weightLines(page)).toHaveCount(3);
    await expect(trendLines(page)).toHaveCount(3);
    await expect(periodButton(page, '1Y')).toHaveAttribute('aria-pressed', 'true');
  });

  test('should show every user of a date when pointing at it', async ({ page }, testInfo) => {
    // Given
    await openSampleChart(page);

    // When
    await pointAtTheLastDate(page, testInfo);

    // Then
    await expect(tooltip(page)).toBeVisible();

    await expect(tooltip(page).getByRole('listitem')).toHaveText([
      'Alex112.4 kg−2.7 kgAfter the run',
      'Sam64.2 kg+2.4 kgMorning',
      'Kim79.6 kg−0.5 kg',
    ]);

    await expect(tooltip(page)).toContainText('Tue, Dec 8, 2026');
    await expect(chart(page).locator('.recharts-active-dot')).toHaveCount(3);
    const region = page.getByRole('region', { name: 'Chart' });
    await expect(region.locator('title').filter({ hasText: /\S/ })).toHaveCount(0);
    await expect(region.locator('[title]')).toHaveCount(0);
  });

  test('should make every control on the chart at least 44 pt large', async ({ page }) => {
    // Given
    await openSampleChart(page);

    // When
    const small = await smallControls(page);
    const trendBox = await trendSwitchLabel(page).boundingBox();

    // Then
    expect(small).toEqual([]);
    expect(trendBox?.width).toBeGreaterThanOrEqual(44);
    expect(trendBox?.height).toBeGreaterThanOrEqual(44);
  });

  for (const [time, at] of [
    ['day', MORNING],
    ['night', LATE_EVENING],
  ] as const) {
    test(`should have no accessibility or colour contrast violations on the chart by ${time}`, async ({
      page,
    }, testInfo) => {
      // Given
      await fixClock(page, at);
      await openSampleChart(page);
      await pointAtTheLastDate(page, testInfo);
      await expect(tooltip(page)).toBeVisible();

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`chart by ${time}.png`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      });
    });
  }
});

const entryCards = (page: Page) =>
  page.getByRole('list', { name: 'Statistics' }).getByRole('listitem');

const openCards = async (page: Page): Promise<void> => {
  await stubEntries(page);
  await stubChartForCards(page);
  await page.goto(FIT_MONITOR_PATH);
  await expect(entryCards(page)).toHaveCount(4);
};

const NO_BOX = { x: Number.NaN, y: Number.NaN, width: Number.NaN, height: Number.NaN };

const boxOf = async (locator: Locator) => {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  return box ?? NO_BOX;
};

const valueLeftOf = async (definition: Locator): Promise<number> =>
  definition.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element.lastChild ?? element);
    return range.getBoundingClientRect().left;
  });

const topOf = async (card: Locator): Promise<number> => (await boxOf(card)).y;

const topsOf = async (cards: Locator): Promise<number[]> =>
  Promise.all((await cards.all()).map(topOf));

test.describe('fit monitor entry cards', () => {
  test.beforeEach(async ({ page }) => {
    await fixClock(page);
    await signIn(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test('should show one card per user with entries, sorted by username, under the chart', async ({
    page,
  }) => {
    // When
    await openCards(page);

    // Then
    await expect(entryCards(page).getByRole('heading', { level: 3 })).toHaveText([
      'AlexYou',
      'Kim',
      'Lee',
      'Sam',
    ]);

    await expect(entryCards(page).first()).toContainText('112.4 kg−0.8 kg (−0.7%) in 3M');

    const chartBottom = await page
      .getByRole('list', { name: 'Legend' })
      .evaluate((legend) => legend.getBoundingClientRect().bottom);

    const [firstTop] = await topsOf(entryCards(page));
    expect(firstTop).toBeGreaterThan(chartBottom);
  });

  test('should show one card per row on a phone', async ({ page }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Desktops show several cards per row');

    // When
    await openCards(page);

    // Then
    const tops = await topsOf(entryCards(page));
    expect(tops).toEqual(tops.toSorted((first, second) => first - second));
    expect(new Set(tops).size).toBe(4);
  });

  test('should show two or more cards per row on desktop', async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo), 'Phones show one card per row');

    // When
    await openCards(page);

    // Then
    const [first, second] = await topsOf(entryCards(page));
    expect(second).toBe(first);
  });

  test('should put the date of the lowest on its line, left of the value on the right', async ({
    page,
  }) => {
    // When
    await openCards(page);

    // Then
    const lowestDate = page.getByText('Dec 8, 2026', { exact: true });
    const lowest = entryCards(page).first().getByRole('definition').filter({ has: lowestDate });
    const date = lowest.locator(lowestDate);
    const lowestBox = await boxOf(lowest);
    const dateBox = await boxOf(date);
    const termBox = await boxOf(entryCards(page).first().getByText('Lowest', { exact: true }));

    expect(lowestBox.height).toBeLessThan(termBox.height * 1.5);
    expect(dateBox.x + dateBox.width).toBeLessThanOrEqual(await valueLeftOf(lowest));
    await expect(lowest).toHaveCSS('text-align', 'right');
  });

  test('should say so on every card when nobody has entries in the period', async ({ page }) => {
    // Given
    await openCards(page);

    // When
    await periodButton(page, '1M').click();

    // Then
    await expect(
      entryCards(page).getByText('No weights in this period', { exact: true }),
    ).toHaveCount(4);
  });

  for (const [time, at, lateColour] of [
    ['day', MORNING, 'rgb(154, 24, 36)'],
    ['night', LATE_EVENING, 'rgb(255, 177, 170)'],
  ] as const) {
    test(`should show a weigh-in 8 days old in red by ${time}`, async ({ page }) => {
      // Given
      await fixClock(page, at);

      // When
      await openCards(page);

      // Then
      await expect(page.getByText('8 days ago')).toHaveCSS('color', lateColour);

      await expect(page.getByText('today', { exact: true }).first()).not.toHaveCSS(
        'color',
        lateColour,
      );
    });

    test(`should have no accessibility or colour contrast violations on the cards by ${time}`, async ({
      page,
    }, testInfo) => {
      // Given
      await fixClock(page, at);
      await openCards(page);

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`entry cards by ${time}.png`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      });
    });

    test(`should have no accessibility or colour contrast violations on the empty cards by ${time}`, async ({
      page,
    }, testInfo) => {
      // Given
      await fixClock(page, at);
      await openCards(page);
      await periodButton(page, '1M').click();

      await expect(
        entryCards(page).getByText('No weights in this period', { exact: true }),
      ).toHaveCount(4);

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`empty entry cards by ${time}.png`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      });
    });
  }
});

const partnerMarks = (cards: Locator) => cards.locator('header > [aria-hidden="true"]');

const legendItems = (page: Page) =>
  page.getByRole('list', { name: 'Legend' }).getByRole('listitem');

const isShown = (image: Locator): Promise<boolean> =>
  image.evaluate(
    (element) =>
      element instanceof HTMLImageElement &&
      element.complete &&
      element.naturalWidth > 0 &&
      getComputedStyle(element).visibility === 'visible',
  );

const openCardsWithPartners = async (page: Page): Promise<void> => {
  await stubEntries(page);
  await stubChartWithPartners(page);
  await page.goto(FIT_MONITOR_PATH);
  await expect(entryCards(page)).toHaveCount(4);
};

const openCardsWithPartnerArt = async (page: Page): Promise<void> => {
  await stubPartnerArt(page, PARTNER_SLOTS_ON_CHART);
  await openCardsWithPartners(page);

  for (const sprite of await page.locator('main img[src*="/media/partners/"]').all()) {
    await expect.poll(() => isShown(sprite)).toBe(true);
  }
};

test.describe('fit monitor partners', () => {
  test.beforeEach(async ({ page }) => {
    await fixClock(page);
    await signIn(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test("should show each user's partner on their card and in the legend", async ({ page }) => {
    // When
    await openCardsWithPartnerArt(page);

    // Then
    await expect(entryCards(page).locator('img')).toHaveCount(3);

    await expect(entryCards(page).filter({ hasText: 'Alex' }).locator('img')).toHaveAttribute(
      'src',
      '/media/partners/partner-03.webp',
    );

    await expect(entryCards(page).filter({ hasText: 'Lee' }).locator('img')).toHaveAttribute(
      'src',
      '/media/partners/partner-12.webp',
    );

    await expect(legendItems(page).filter({ hasText: 'Sam' }).locator('img')).toHaveAttribute(
      'src',
      '/media/partners/partner-07.webp',
    );

    await expect(entryCards(page).filter({ hasText: 'Alex' }).getByRole('button')).toHaveCount(0);
  });

  test('should show the initial in the ring of a user without a partner', async ({ page }) => {
    // When
    await openCardsWithPartnerArt(page);

    // Then
    const kim = entryCards(page).filter({ hasText: 'Kim' });
    await expect(kim.locator('img')).toHaveCount(0);
    await expect(partnerMarks(kim)).toHaveText('K');
    await expect(legendItems(page).filter({ hasText: 'Kim' }).locator('img')).toHaveCount(0);
  });

  test('should show the initials when the partner art is missing', async ({ page }) => {
    // Given
    await stubPartnerArt(page, []);

    // When
    await openCardsWithPartners(page);

    // Then
    await expect(page.locator('main img[src*="/media/partners/"]')).toHaveCount(0);

    await expect(partnerMarks(entryCards(page))).toHaveText(['A', 'K', 'L', 'S']);
  });

  test('should show the initials of the users whose partner art is missing', async ({ page }) => {
    // Given
    await stubPartnerArt(page, [3]);

    // When
    await openCardsWithPartners(page);

    // Then
    const alexSprite = entryCards(page).filter({ hasText: 'Alex' }).locator('img');
    await expect(alexSprite).toHaveAttribute('src', '/media/partners/partner-03.webp');
    await expect.poll(() => isShown(alexSprite)).toBe(true);

    await expect(partnerMarks(entryCards(page).filter({ hasText: 'Sam' }))).toHaveText('S');
    await expect(partnerMarks(entryCards(page).filter({ hasText: 'Lee' }))).toHaveText('L');
    await expect(legendItems(page).filter({ hasText: 'Sam' }).locator('img')).toHaveCount(0);
    await expect(legendItems(page).filter({ hasText: 'Lee' }).locator('img')).toHaveCount(0);
  });

  for (const [time, at] of [
    ['day', MORNING],
    ['night', LATE_EVENING],
  ] as const) {
    test(`should have no accessibility or colour contrast violations with partners by ${time}`, async ({
      page,
    }, testInfo) => {
      // Given
      await fixClock(page, at);
      await openCardsWithPartnerArt(page);

      // When
      const results = await new AxeBuilder({ page }).analyze();

      // Then
      expect(results.violations).toEqual([]);

      await testInfo.attach(`cards and legend with partners by ${time}.png`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      });
    });
  }
});

const reminderMessage = (page: Page) => page.getByText('Your last weight is 8 days old.');

const reminderNote = (page: Page) =>
  page
    .locator('div')
    .filter({ has: reminderMessage(page) })
    .last();

const homeTile = (page: Page) => page.getByRole('link', { name: /^No\. \d+ Fit Monitor/ });

const lateUserOf = (testInfo: TestInfo) => {
  const user = E2E_LATE_USERS[testInfo.project.name];

  if (user === undefined) {
    throw new Error(`No late user for the project ${testInfo.project.name}`);
  }

  return user;
};

const openSampleReminder = async (page: Page, path: string): Promise<void> => {
  await stubEntries(page);
  await stubChart(page);
  await stubDueReminder(page);
  await page.goto(path);
  await expect(reminderMessage(page)).toBeVisible();
};

test.describe('fit monitor reminder', () => {
  test.beforeEach(async ({ page }) => {
    await fixClock(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  for (const [view, path] of [
    ['Chart', FIT_MONITOR_PATH],
    ['Entries', FIT_MONITOR_ENTRIES_PATH],
  ] as const) {
    test(`should make every control at least 44 pt large on ${view} with the note`, async ({
      page,
    }) => {
      // Given
      await signIn(page);

      // When
      await openSampleReminder(page, path);

      // Then
      expect(await smallControls(page)).toEqual([]);
    });

    for (const [time, at] of [
      ['day', MORNING],
      ['night', LATE_EVENING],
    ] as const) {
      test(`should have no accessibility or colour contrast violations on ${view} with the note by ${time}`, async ({
        page,
      }, testInfo) => {
        // Given
        await fixClock(page, at);
        await signIn(page);
        await openSampleReminder(page, path);

        // When
        const results = await new AxeBuilder({ page }).analyze();

        // Then
        expect(results.violations).toEqual([]);

        await testInfo.attach(`fit monitor reminder on ${view} by ${time}.png`, {
          body: await page.screenshot(),
          contentType: 'image/png',
        });
      });
    }
  }

  test.describe('against the real API', () => {
    test.describe.configure({ mode: 'serial' });

    test('should remind a late user until they add a weight', async ({ page }, testInfo) => {
      skipUnlessRealApiProject(testInfo);

      // Given
      await signIn(page, lateUserOf(testInfo));
      await makeLateToWeighIn(page);

      // When
      await page.goto('/');

      // Then
      await expect(homeTile(page)).toContainText('1 waiting');

      // When
      await homeTile(page).click();

      // Then
      await expect(reminderMessage(page)).toBeVisible();
      await tab(page, 'Entries').click();
      await expect(viewHeading(page)).toHaveText(['Entries']);
      await expect(reminderMessage(page)).toBeVisible();

      // When
      await reminderNote(page).getByRole('button', { name: ADD_WEIGHT }).click();
      const dialog = addDialog(page);
      await dialog.getByRole('textbox', { name: 'Weight' }).fill('79.5');
      await dialog.getByRole('button', { name: 'Save' }).click();

      // Then
      await expect(dialog).toBeHidden();
      await expect(reminderMessage(page)).toHaveCount(0);
      await page.getByRole('link', { name: 'Back to the Dex' }).click();
      await expect(homeTile(page)).toBeVisible();
      await expect(homeTile(page)).not.toContainText('waiting');
    });

    test('should not remind another user while one is late', async ({ page }, testInfo) => {
      skipUnlessRealApiProject(testInfo);

      // Given
      await signIn(page, lateUserOf(testInfo));
      await makeLateToWeighIn(page);
      await page.context().clearCookies();
      await signIn(page, E2E_SECOND_USER);

      // When
      await page.goto('/');

      // Then
      await expect(homeTile(page)).toBeVisible();
      await expect(homeTile(page)).not.toContainText('waiting');

      for (const path of [FIT_MONITOR_PATH, FIT_MONITOR_ENTRIES_PATH]) {
        const statusLoaded = page.waitForResponse('**/api/m/fit-monitor/status');
        await page.goto(path);
        await statusLoaded;
        await expect(page.getByRole('button', { name: ADD_WEIGHT }).first()).toBeVisible();
        await expect(page.getByText(/^Your last weight is/)).toHaveCount(0);
      }
    });
  });
});

const TITLE_ART = 'place-title.webp';
const EMPTY_ART = 'place-empty.webp';
const REMINDER_ART = 'place-reminder.webp';

const NO_WEIGHTS_YET = 'No weights yet. Add your first one.';
const NO_WEIGHTS_IN_PERIOD = 'No weights in this period.';

const placeArt = (page: Page, file: string) => page.locator(`img[src$="/${file}"]`);
const allPlaceArt = (page: Page) => page.locator('img[src*="/place-"]');

const openEmptyPeriod = async (page: Page): Promise<void> => {
  await openSampleChart(page);
  await periodButton(page, '1M').click();
  await expect(page.getByText(NO_WEIGHTS_IN_PERIOD, { exact: true })).toBeVisible();
};

const openWithoutWeights = async (page: Page, path: string): Promise<void> => {
  await stubEntries(page);
  await stubNoWeights(page);
  await page.goto(path);
  await expect(page.getByText(NO_WEIGHTS_YET)).toBeVisible();
};

const openEmptyEntries = async (page: Page): Promise<void> => {
  await openWithoutWeights(page, FIT_MONITOR_ENTRIES_PATH);
  await expect(picker(page)).toBeVisible();
};

const openChartWithNote = async (page: Page): Promise<void> => {
  await openSampleReminder(page, FIT_MONITOR_PATH);
  await expect(weightLines(page)).toHaveCount(3);
};

const openEntriesWithNote = async (page: Page): Promise<void> => {
  await openSampleReminder(page, FIT_MONITOR_ENTRIES_PATH);
  await expect(picker(page)).toBeVisible();
};

const STATES_WITHOUT_WEIGHTS = [
  {
    state: 'an empty Chart',
    message: NO_WEIGHTS_YET,
    open: (page: Page) => openWithoutWeights(page, FIT_MONITOR_PATH),
  },
  { state: 'empty Entries', message: NO_WEIGHTS_YET, open: openEmptyEntries },
];

const EMPTY_STATES = [
  ...STATES_WITHOUT_WEIGHTS,
  { state: 'an empty period', message: NO_WEIGHTS_IN_PERIOD, open: openEmptyPeriod },
];

const REMINDER_STATES = [
  { state: 'Chart with the note', open: openChartWithNote },
  { state: 'Entries with the note', open: openEntriesWithNote },
];

const coveredByArt = (page: Page) =>
  allPlaceArt(page).evaluateAll((images) => {
    const ROUNDING_PX = 0.5;

    const overlap = (one: DOMRect, other: DOMRect): boolean =>
      Math.min(one.right, other.right) - Math.max(one.left, other.left) > ROUNDING_PX &&
      Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top) > ROUNDING_PX;

    const hasText = (node: Node): boolean =>
      node.nodeType === Node.TEXT_NODE && node.textContent?.trim() !== '';

    const boxesOfText = (node: Node) => {
      const range = document.createRange();
      range.selectNode(node);

      return [...range.getClientRects()].map((box) => ({
        name: node.textContent,
        box,
      }));
    };

    const texts = [...document.body.querySelectorAll('*')]
      .flatMap((element) => [...element.childNodes])
      .filter(hasText)
      .flatMap(boxesOfText);

    const controls = [...document.querySelectorAll('a, button, input, select, textarea')].map(
      (element) => ({
        name: element.outerHTML.slice(0, 80),
        box: element.getBoundingClientRect(),
      }),
    );

    return images.flatMap((image) =>
      [...controls, ...texts]
        .filter(({ box }) => overlap(image.getBoundingClientRect(), box))
        .map(({ name }) => name),
    );
  });

test.describe('fit monitor art', () => {
  test.beforeEach(async ({ page }) => {
    await fixClock(page);
    await signIn(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test('should show the title art at the right edge on both tabs', async ({ page }) => {
    // Given
    await stubPlaceArt(page);
    await openSampleChart(page);

    for (const view of ['Chart', 'Entries']) {
      // When
      await tab(page, view).click();
      await expect(viewHeading(page)).toHaveText([view]);

      // Then
      const art = await boxOf(placeArt(page, TITLE_ART));
      const section = await boxOf(page.getByRole('region', { name: view }));
      expect(art.x + art.width).toBeCloseTo(section.x + section.width, 0);
    }
  });

  test('should centre the title art on the title on a phone', async ({ page }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Phones only');

    // Given
    await stubPlaceArt(page);

    // When
    await openSampleChart(page);

    // Then
    const art = await boxOf(placeArt(page, TITLE_ART));
    const heading = await boxOf(title(page));
    expect(art).toMatchObject({ width: 56, height: 56 });
    expect(art.y + art.height / 2).toBeCloseTo(heading.y + heading.height / 2, 0);
  });

  test('should stand the title art on the line of the tabs on desktop', async ({
    page,
  }, testInfo) => {
    test.skip(isPhone(testInfo), 'Desktop only');

    // Given
    await stubPlaceArt(page);

    // When
    await openSampleChart(page);

    // Then
    const art = await boxOf(placeArt(page, TITLE_ART));
    const tabList = await boxOf(tabs(page));
    const gapToTheLine = tabList.y + tabList.height - (art.y + art.height);
    expect(art).toMatchObject({ width: 80, height: 80 });
    expect(gapToTheLine).toBeGreaterThanOrEqual(0);
    expect(gapToTheLine).toBeLessThanOrEqual(2);
  });

  test('should let clicks through the title art', async ({ page }) => {
    // Given
    await stubPlaceArt(page);
    await openSampleChart(page);
    const art = placeArt(page, TITLE_ART);
    await expect(art).toBeVisible();

    // When
    const takesClicks = await art.evaluate((image) => {
      const { left, top, width, height } = image.getBoundingClientRect();
      return document.elementFromPoint(left + width / 2, top + height / 2) === image;
    });

    // Then
    expect(takesClicks).toBe(false);
  });

  test('should show the reminder art left of the message on desktop', async ({
    page,
  }, testInfo) => {
    test.skip(isPhone(testInfo), 'Desktop only');

    // Given
    await stubPlaceArt(page);

    // When
    await openSampleReminder(page, FIT_MONITOR_PATH);

    // Then
    const art = await boxOf(placeArt(page, REMINDER_ART));
    const message = await boxOf(reminderMessage(page));
    expect(art).toMatchObject({ width: 44, height: 44 });
    expect(art.x + art.width).toBeLessThanOrEqual(message.x);
  });

  test('should hide the reminder art on a phone', async ({ page }, testInfo) => {
    test.skip(!isPhone(testInfo), 'Phones only');

    // Given
    await stubPlaceArt(page);

    // When
    await openSampleReminder(page, FIT_MONITOR_PATH);

    // Then
    await expect(placeArt(page, TITLE_ART)).toBeVisible();
    await expect(placeArt(page, REMINDER_ART)).toHaveCSS('display', 'none');
  });

  test('should keep the note and the page in place when art shows', async ({ page }) => {
    // Given
    await stubMissingPlaceArt(page);
    await openChartWithNote(page);
    await expect(allPlaceArt(page)).toHaveCount(0);
    const noteWithoutArt = await boxOf(reminderNote(page));
    const chartWithoutArt = await boxOf(page.getByRole('region', { name: 'Chart' }));

    // When
    await stubPlaceArt(page);
    await openChartWithNote(page);
    await expect(placeArt(page, TITLE_ART)).toBeVisible();

    // Then
    expect(await boxOf(reminderNote(page))).toEqual(noteWithoutArt);
    expect(await boxOf(page.getByRole('region', { name: 'Chart' }))).toEqual(chartWithoutArt);
  });

  for (const { state, message, open } of EMPTY_STATES) {
    test(`should make room above the message of ${state} only when its art exists`, async ({
      page,
    }) => {
      // Given
      await stubMissingPlaceArt(page);
      await open(page);
      await expect(allPlaceArt(page)).toHaveCount(0);
      const withoutArt = await boxOf(page.getByText(message, { exact: true }));

      // When
      await stubPlaceArt(page);
      await open(page);

      // Then
      const art = await boxOf(placeArt(page, EMPTY_ART));
      const withArt = await boxOf(page.getByText(message, { exact: true }));
      expect(art).toMatchObject({ width: 96, height: 96 });
      expect(art.x + art.width / 2).toBeCloseTo(withArt.x + withArt.width / 2, 0);
      expect(withArt.y - (art.y + art.height)).toBeCloseTo(12, 0);
      expect(withArt.y - withoutArt.y).toBeCloseTo(108, 0);
    });
  }

  for (const { state, open } of [...REMINDER_STATES, ...EMPTY_STATES]) {
    test(`should cover no text and no control with the art of ${state}`, async ({ page }) => {
      // Given
      await stubPlaceArt(page);

      // When
      await open(page);
      await expect(placeArt(page, TITLE_ART)).toBeVisible();

      // Then
      expect(await coveredByArt(page)).toEqual([]);
    });
  }

  for (const { state, open } of STATES_WITHOUT_WEIGHTS) {
    for (const [time, at] of [
      ['day', MORNING],
      ['night', LATE_EVENING],
    ] as const) {
      test(`should have no accessibility or colour contrast violations with the art of ${state} by ${time}`, async ({
        page,
      }, testInfo) => {
        // Given
        await fixClock(page, at);
        await stubPlaceArt(page);
        await open(page);
        await expect(placeArt(page, TITLE_ART)).toBeVisible();

        // When
        const results = await new AxeBuilder({ page }).analyze();

        // Then
        expect(results.violations).toEqual([]);

        await testInfo.attach(`art of ${state} by ${time}.png`, {
          body: await page.screenshot({ fullPage: true }),
          contentType: 'image/png',
        });
      });
    }
  }
});
