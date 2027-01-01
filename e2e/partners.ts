import type { Page, Route } from '@playwright/test';

const SPRITE_SIZE = 192;
const PARTNER_FILE = /partner-(\d+)\.webp$/;

interface PartnerBody {
  slot: number | null;
}

interface AccountsBody {
  accounts: { username: string; partnerSlot: number | null }[];
}

export const generatedSprite = async (page: Page): Promise<Buffer> => {
  const dataUrl = await page.evaluate((size) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');

    if (context !== null) {
      context.fillStyle = '#2f7d32';
      context.fillRect(size / 4, size / 4, size / 2, size / 2);
    }

    return canvas.toDataURL('image/png');
  }, SPRITE_SIZE);

  return Buffer.from(dataUrl.split(',')[1] ?? '', 'base64');
};

const slotOfArt = (url: string): number => Number(PARTNER_FILE.exec(url)?.[1]);

export const stubPartnerArt = async (page: Page, slots: number[]): Promise<void> => {
  const sprite = await generatedSprite(page);

  await page.route('**/media/partners/partner-*.webp', (route: Route) => {
    if (!slots.includes(slotOfArt(route.request().url()))) {
      return route.fulfill({ status: 404 });
    }

    return route.fulfill({ body: sprite, contentType: 'image/png' });
  });
};

// All projects sign in as the same e2e users at once, so a test must not save a slot on the server:
// the PUT is answered here and the choice stays in this page. Only "No partner" is saved for real,
// because every e2e user already has it.
export const stubYourPartner = async (
  page: Page,
  slots: number[],
  current: number | null = null,
): Promise<void> => {
  let slot = current;

  const answerPartner = (route: Route) => {
    if (route.request().method() !== 'PUT') {
      return route.fulfill({ json: { slot } });
    }

    slot = (route.request().postDataJSON() as PartnerBody).slot;
    return route.fulfill({ status: 204 });
  };

  await stubPartnerArt(page, slots);
  await page.route('**/api/partners', (route) => route.fulfill({ json: { slots } }));
  await page.route('**/api/partner', answerPartner);
};

export const stubAccountPartner = async (
  page: Page,
  username: string,
  slot: number,
): Promise<void> => {
  await stubPartnerArt(page, [slot]);

  await page.route('**/api/auth/accounts', async (route) => {
    const response = await route.fetch();
    const { accounts } = (await response.json()) as AccountsBody;

    const withPartner = accounts.map((account) =>
      account.username === username ? { ...account, partnerSlot: slot } : account,
    );

    await route.fulfill({ response, json: { accounts: withPartner } });
  });
};
