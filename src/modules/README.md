# Modules

A module is a page inside HomeDex with its own screens, API endpoints and data, for example a shopping list. Each module is one folder in `src/modules/<id>/`. The platform finds modules on its own, so adding a module never changes `src/platform/`, and removing one is one action: delete its folder, or set `enabled: false` in its manifest.

## Layout

A module is laid out like the platform, scaled down. Create a folder only when you need it.

```
src/modules/<id>/
  manifest.ts            what the platform reads first (required)
  frontend/
    index.tsx            the module's page, as the default export (required)
    pages/<name>/        screens, with pages/<name>/components/ for parts only that screen uses
                         and pages/<name>/internal/ for its other code (hooks, helpers)
    components/<name>/   pure components the module reuses
    features/<name>/     logic (hooks, data access, state) behind an index.ts, private files in internal/
    locales/             the module's text: one file per language (en.ts, pl.ts), and index.ts with the module's useText hook
  backend/
    index.ts             exports register(ctx)
    domain/<name>/       logic of one area behind an index.ts, repositories in internal/
    routes/              thin HTTP handlers: validate, call a domain service, shape the response
    migrations/          NNN_name.sql
    dev-data/            mock data for testing by hand: index.ts exports devData (see Data)
  shared/                code both sides import: limits, schemas, payload types (optional)
```

`backend/` is optional: a module may be only a page.

## Manifest

```ts
import { defineModule } from '#platform/shared';

export default defineModule({
  id: 'shopping-list',
  icon: 'cart',
  route: '/m/shopping-list',
  enabled: true,
});
```

- `id`: kebab-case and equal to the folder name. `platform` is reserved.
- `icon`: one of the icon names in `src/platform/shared/icons/iconNames.ts`.
- `route`: always `/m/<id>`.
- `enabled`: `false` hides the page and the tile, does not mount the endpoints and does not run the migrations. The backend code of a disabled module is never imported.
- `quickActions` (optional, unused for now): `[{ id, keyword }]`, where `id` is kebab-case and `keyword` one lowercase word. This is a placeholder until quick actions are designed.
- `requestBodyLimitKb` (optional): the largest JSON body the module's endpoints accept, in kB, a whole number from 1 to 5120 (5 MB). For modules that receive large bodies, such as photos; platform routes and modules without it keep 100 kB.

Every enabled module gets one shared tile on the home screen, created at server start, with the manifest's `icon` (a changed icon is picked up at the next start). Disabling or deleting the module hides the tile; the users' pins stay for when it comes back.

The manifest holds no text. The module's name and description, shown on its tile in the user's language, live in its locale files under `manifest` (see Text below).

The server validates every manifest at startup and refuses to start when one is invalid.

## Frontend

`frontend/index.tsx` default-exports the module's page. The platform loads it lazily and shows it at `/m/<id>` and every path below it, inside the app layout and behind the login. The page can split its paths with React Router's `<Routes>` and relative paths:

```tsx
import { Panel, useCurrentUser } from '#platform/frontend';
import { Route, Routes } from 'react-router';
import { ListPage } from './pages/list/ListPage.tsx';

const ShoppingList = () => (
  <Routes>
    <Route index element={<ListPage />} />
  </Routes>
);

export default ShoppingList;
```

Each screen sits in the platform's `ModulePage`, which brings the title with a back arrow to the Dex before it. A module's pages start at the top of the screen, so the header stays in place when the content changes height:

```tsx
import { LoadFailed, LoadingStatus, ModulePage } from '#platform/frontend';
import { useItems } from '../../features/items/index.ts';
import { useText } from '../../locales/index.ts';
import { ItemList } from './components/ItemList.tsx';

export const ListPage = () => {
  const text = useText('list');
  const items = useItems();

  const retry = (): void => {
    void items.refetch();
  };

  return (
    <ModulePage title={text.title}>
      {items.isPending && <LoadingStatus />}
      {items.isError && <LoadFailed message={text.loadFailed} onRetry={retry} />}
      {items.data && <ItemList items={items.data} />}
    </ModulePage>
  );
};
```

A module with several views puts `ModuleTabs` first in `ModulePage`, in a layout route around the views. The views then render no `ModulePage` of their own, or the title shows twice:

```tsx
// frontend/ModuleLayout.tsx
import { ModulePage, ModuleTabs } from '#platform/frontend';
import { History, List } from 'lucide-react';
import { Outlet } from 'react-router';
import manifest from '../manifest.ts';
import { useText } from './locales/index.ts';

export const ModuleLayout = () => {
  const text = useText('layout');

  return (
    <ModulePage title={text.title} wide>
      <ModuleTabs
        label={text.views}
        tabs={[
          { to: manifest.route, label: text.items, icon: List },
          { to: `${manifest.route}/history`, label: text.history, icon: History },
        ]}
      />
      <Outlet />
    </ModulePage>
  );
};
```

```tsx
// frontend/index.tsx
import { Route, Routes } from 'react-router';
import { ModuleLayout } from './ModuleLayout.tsx';
import { HistoryPage } from './pages/history/HistoryPage.tsx';
import { ItemsPage } from './pages/items/ItemsPage.tsx';

const ShoppingList = () => (
  <Routes>
    <Route element={<ModuleLayout />}>
      <Route index element={<ItemsPage />} />
      <Route path="history" element={<HistoryPage />} />
    </Route>
  </Routes>
);

export default ShoppingList;
```

- Wrap the module's screen in `ModulePage` (the back arrow, the title, `wide` for two columns). Show `LoadingStatus` while data loads and `LoadFailed` with the module's own message when it fails.
- `ModuleTabs` shows tabs under the title on desktops and a bottom tab bar on phones. A tab can have a `shortLabel` for the bottom bar and a `badge` (`count` and its screen-reader `label`), shown while the count is above 0 and the tab is not open. A bottom-bar label (`shortLabel`, else `label`) must fit on one line; it is never cut short, because the visible text stays in the link's accessible name. Both forms render and CSS shows one, so the breakpoint stays in Tailwind: switch a module's own phone and desktop layouts with Tailwind's `lg:` classes too, not with a JavaScript media query.
- `useCurrentUser()` always has a user on a module's page.
- Text the user sees comes from the module's locale files (see Text below), never from literals in the code.
- Build the screen from the platform's components (`Panel`, `Button`, `TextInput`, ...) so it follows the theme. `Dialog` shows content over the page: a bottom sheet on phones and a centered dialog from the `sm` breakpoint; focus stays inside. Colors, radii and fonts come from the theme tokens, never raw values such as `bg-white` or `text-black`: themes such as the dark night one override the same tokens, so only token colors follow them. For statuses there are `dex-red`, `dex-amber`, `dex-green` and `dex-blue`: `*-text` for text on panels, and `*-soft` as a pill's background with the matching `*-text` on it. `dex-series-1` to `dex-series-6` are for lines and marks that tell items apart, such as users on a chart; at least 3:1 on panels, cards and dialogs in every theme; past six, start again from `dex-series-1`.
- Call the module's endpoints with the platform's HTTP client from `#platform/frontend`: `getJson`, `postForJson`, `post` (for a write that answers without a body), `put` and `del`. Paths start after `/api`, so the module's own are `/m/<id>/...` (`getJson('/m/shopping-list/items')`). Writes always send `Content-Type: application/json`, as the backend requires. A request the server refuses throws an `ApiError`; its `status` tells, for example, a 409 apart.
- For data other users change, load it with `useLiveQuery({ queryKey, queryFn })` from `#platform/frontend`: it refetches every 15 s while the page is visible and when the window gets focus. Pass `refreshIntervalMs` when the data needs another interval, `skipToken` as `queryFn` while there is nothing to load (it then ignores focus), and `keepPrevious: true` to show the previous answer while another key loads.
- For "done, with Undo" feedback, show `UndoNotice` with `useNotice<Notice>()` from `#platform/frontend`: `show(notice)` replaces the current notice, which hides after 6 s; pass `pause` and `resume` as `onPause` and `onResume`, so it stays while it has the pointer or the focus. A new notice starts its full 6 s even then.
- Any request that answers 401 ends the session, and the user lands on the login page. A module needs no handling for it.
- The platform clears the tab's whole `sessionStorage` at sign-in and sign-out, so data a module keeps there never reaches the next user of a shared device. `localStorage` belongs to the device and stays.
- If a module's page crashes or its code cannot be loaded, the platform shows a message with a reload button instead; the rest of HomeDex keeps working.

## Text

The UI text of a module lives in one file per language, `frontend/locales/<language>.ts`: `en.ts` and one file for every other language the platform supports (today `pl.ts`). The platform finds these files on its own and loads each one into a namespace named after the module's id. The keys follow the module's folders, like the platform's:

- `manifest.name` (up to 60 characters) and optionally `manifest.description` (up to 140): the module's tile on the home screen. Required in every language;
- one top-level key per page folder, camelCased (`pages/list/` is `list`), with the page's own components nested inside it;
- `components.<name>` for each of the module's components in `components/<name>/`;
- `common` only for text two or more places share, grouped by kind (`common.actions`, `common.errors`). Move a string there when the second use appears, and only when the meaning is the same, not just the English words.

```ts
// frontend/locales/en.ts
export default {
  manifest: {
    name: 'Shopping list',
    description: 'What we need from the shop',
  },
  common: {
    actions: { tryAgain: 'Try again' },
  },
  list: {
    title: 'Shopping list',
    greeting: 'Hi, {{username}}!',
    count_one: '{{count}} item',
    count_other: '{{count}} items',
  },
} as const;
```

`as const` matters: it lets the types see each message. `frontend/locales/index.ts` registers the namespace and makes the module's hook:

```ts
// frontend/locales/index.ts
import { textHook } from '#platform/frontend';
import type en from './en.ts';

declare module 'i18next' {
  interface ResourceNamespaceMap {
    'shopping-list': typeof en;
  }
}

export const useText = textHook('shopping-list');
```

Pages, components and features import `useText` from `locales/index.ts` and read a section of the file:

```tsx
const text = useText('list');

text.title; // "Shopping list"
text.greeting({ username }); // "Hi, Misty!"
text.count({ count: 3 }); // "3 items"
```

- Plain text is a string. Text with `{{values}}` is a function that takes exactly those values, and plural forms (`_one`, `_other`, ...) become one function that takes `count`. A wrong name or a missing value fails the typecheck, and Cmd+click opens the message in `en.ts`.
- Use `<Trans>` from `react-i18next` for text that contains markup, such as a link or `<code>`: `<Trans ns="shopping-list" i18nKey="list.help" components={{ code: <code /> }} />`.
- A module owns all its text, even words the platform has too: the platform's keys are not part of its public API.

Every other language mirrors `en.ts` and is checked against it, both by the typecheck and by the platform's locale test, which fails when a module misses a language, a key, a `{{value}}`, a markup tag or a plural form the language needs (Polish has `_one`, `_few`, `_many` and `_other`):

```ts
// frontend/locales/pl.ts
import type { Translation } from '#platform/frontend';
import type en from './en.ts';

export default {
  manifest: {
    name: 'Lista zakupów',
    description: 'Czego potrzebujemy ze sklepu',
  },
  common: {
    actions: { tryAgain: 'Spróbuj ponownie' },
  },
  list: {
    title: 'Lista zakupów',
    greeting: 'Cześć, {{username}}!',
    count_one: '{{count}} produkt',
    count_few: '{{count}} produkty',
    count_many: '{{count}} produktów',
    count_other: '{{count}} produktu',
  },
} as const satisfies Translation<typeof en>;
```

Write natural text rather than a word-for-word translation, and avoid forms that assume the reader's gender.

Lint rejects literal text in JSX and in attributes the user sees or hears (`label`, `title`, `placeholder`, `aria-label`, ...). User data, such as an item's name, is never translated.

## Art

A module can show art, such as sprites or decorations. The files live in `assets/modules/<id>/` (`ASSETS_DIR/modules/<id>/`), committed next to the scene art and copied into the Docker image with it, and the server serves them at `/media/modules/<id>/<file>`. Replacing a file changes the look with no code change (in Docker, from the next image). File names use only URL-safe characters (ASCII letters, digits, `-`, `_`, `.` and `/` for subfolders): `moduleArtUrl` and `assetUrl` do not encode them. When a module is removed for good, delete its `assets/modules/<id>/` folder too: deleting the module's folder leaves its art there and still served, just as its data stays.

```tsx
import { AssetImage, moduleArtUrl } from '#platform/frontend';
import manifest from '../../../manifest.ts';

<AssetImage src={moduleArtUrl(manifest.id, 'banner.webp')} className="size-24" />;
```

- `moduleArtUrl(moduleId, file)` builds the URL of a file in the module's folder; modules normally use it. `assetUrl(path)` builds the URL of any file in `ASSETS_DIR`, for the rare file outside the module's folder.
- `AssetImage` keeps its box (size it with `className`) but stays invisible while the file loads, shows it once loaded, and renders nothing when the file is missing or fails to load: no gap and no broken image.
- Art is optional and decorative. `AssetImage` hides it from screen readers, and anything the user must understand comes as text. The module looks complete without any art file, and art never covers text or controls.
- A module that handles a missing file in its own way, such as a picker that hides the choices without art, uses `moduleArtUrl` with its own `<img>`.
- A module gets its own background scene from `scene/day/background.webp` and `scene/night/background.webp` in its folder, the same size as the normal scene (1408 × 768 px): the platform shows them while the module's pages are open, with no module code, and falls back to the normal scene when one is missing.
- Show an account's partner with `AssetImage` and `partnerArtUrl(slot)` (both from `#platform/frontend`); the backend gets the slot as `partnerSlot` from `ctx.accounts()` (`null` without a partner, or when its art file is gone) and sends it to the page. A module stores no partner of its own.

## Backend

`backend/index.ts` exports `register`. The platform calls it once at startup with the module's context:

```ts
import type { RegisterModule } from '#platform/backend';
import { itemsRoutes } from './routes/items.ts';

export const register: RegisterModule = ({ router, storage, currentUser, logger }) => {
  router.use('/items', itemsRoutes(storage, currentUser));
};
```

| `ctx`          | What it is                                                                                                     |
| -------------- | -------------------------------------------------------------------------------------------------------------- |
| `id`           | The module's id                                                                                                |
| `router`       | An Express router, mounted at `/api/m/<id>` behind the login (a request without a session: 401)                |
| `storage`      | The database (`prepare`, `exec`, `transaction`), the same SQLite file as the platform                          |
| `currentUser`  | `currentUser(req)` returns `{ id, username }` of the signed-in user                                            |
| `logger`       | `info`, `warn`, `error`; every line starts with `[<id>]`                                                       |
| `today`        | `today()` returns today's date as `YYYY-MM-DD` in the household time zone (`TZ`)                               |
| `setTileBadge` | `setTileBadge((accountId) => count)` shows the count to that user on the module's home tile when it is above 0 |
| `accounts`     | `accounts()` returns the active accounts as `{ id, username, partnerSlot }`, sorted by id                      |

- Every write request (`POST`, `PUT`, `PATCH`, `DELETE`) must send `Content-Type: application/json`, even without a body, and come from the app's own origin. The platform checks both for all of `/api`. A body larger than the module's limit (100 kB, or the manifest's `requestBodyLimitKb`) answers 413 before the handler runs.
- An error thrown in a handler becomes a 500 with `{ error: 'Internal error' }` and is logged. Map expected failures (bad input, not found) to their status in the route, with the status codes from `#platform/shared` (`BAD_REQUEST`, `NOT_FOUND`, `CONFLICT`, and `CREATED`, `NO_CONTENT` for success). For a domain error with a `code`, end the router with `router.use(domainErrorHandler(ItemError))` from `#platform/backend`: it answers that class with the status of its code and `{ error: message }`, and passes every other error on. The codes `invalid`, `not_found`, `forbidden` and `conflict` answer 400, 404, 403 and 409; any other code needs a table, such as `domainErrorHandler(TrainerError, { taken: CONFLICT })`, which may also override a default.
- The platform calls the `setTileBadge` function on every tiles request, so it must be cheap and synchronous: one quick query, no network. The count is a whole number; anything else is logged and shows no badge. Call `setTileBadge` at most once, in `register`; a second call throws. If the function throws, the error is logged and the tile shows no badge.
- If `register` throws, the server does not start.
- `accounts()` reads the accounts on every call, so a renamed account has its new name at once and an archived one drops out. Store an `account_id`, never a copy of the username, and read names from `accounts()`.

## Data

- Migrations are `backend/migrations/NNN_name.sql` (`001_items.sql`, `002_...`). They run at startup, in order, once each, tracked under the module's id.
- Every table name starts with the id in snake_case plus `_`: module `shopping-list` creates `shopping_list_items`.
- A merged migration is final: never edit it, add a new one. The server refuses to start when an applied migration's file has changed.
- Removing or disabling a module leaves its tables and data. Deleting data is a separate, deliberate step.
- Mock data (optional): `backend/dev-data/index.ts` exports `devData: ModuleDevData` (type from `#platform/backend`) with `seed(ctx)` and `wipe(storage, ids)`. `npm run dev-data -- seed` calls `seed` with `{ storage, today, accounts }` (`accounts` holds at least one active account) in a transaction; it returns the ids of what it added, and `wipe` gets them back to remove exactly that, skipping ids already gone. Seeding again wipes the earlier mock data first. Write through the module's own domain services, so the data follows the module's rules, and give dates relative to `today`. Only that command runs it: the server never imports `dev-data/`, and the Docker image leaves it out. `wipe --all` needs no module code: it empties the tables the module's migrations create.

## Optional props

The typecheck runs with `exactOptionalPropertyTypes`: an optional key must be left out, not set to `undefined`. `#platform/shared` has four helpers for it:

- `includeIf(condition, props)` spreads the props only when the condition holds.
- `definedProps({ key })` spreads only the keys whose value is not `undefined` (`null` stays).
- `valueIf(condition, value)` is the value or `undefined`, in place of `condition ? value : undefined`.
- `lookup(record, key)` is `record[key]`, or `undefined` when the key is `undefined`.

For a stored value that can be empty (`T | null`), `applyIfNotNull(value, fn)` is `fn(value)`, or `null` when the value is `null`, in place of `value === null ? null : fn(value)`.

```tsx
import { applyIfNotNull, definedProps, includeIf, lookup } from '#platform/shared';

onAdd({ text: itemText, ...includeIf(amount.trim() !== '', { amount }) }, clear);

<TextInput label={text.name} {...definedProps({ error: lookup(text.errors, error) })} />;

const draft = applyIfNotNull(text, parsed);
```

Keep a ternary when the value needs the condition to narrow its type, is built by calling a function on an optional value, or is `null` while its source value is not `null`.

## Rules

- A module imports only its own files and the platform's public APIs: `manifest.ts` only `#platform/shared`, `frontend/` only `#platform/frontend` and `#platform/shared`, `backend/` only `#platform/backend` and `#platform/shared`. Never another module, never the platform's internals. Packages from `package.json` (React, React Router, TanStack Query, zod) are fine.
- `shared/` imports only its own files, `#platform/shared` and the packages that both the browser and the server load, such as zod; both sides of the same module may import it (the manifest may not). Both sides load it, so it uses only what both have: no React or other browser-only package, no server-only package such as Express, no Node built-ins, no globals of one side only (`document`, `process`) and no `Temporal`. Lint checks it, reading the packages from `package.json`; a new package that both sides load goes in `BROWSER_AND_SERVER_DEPENDENCIES` in `eslint.config.js`. It holds limits, zod schemas, payload types and small pure functions, so the form and the server accept the same input.
- To compare or search text the way quick-find does, without regard to case or diacritics ("Żółw" matches "zolw"), fold both sides with `foldText` from `#platform/shared`, in the frontend and the backend alike.
- Inside a module the platform's layer rules apply: components are pure and import no pages or features; features and domains are used only through their `index.ts`; domains do not import routes. `npm run verify` checks all of it with lint.
- The contract test (`tests/modules/contract.test.ts`) checks every module: the required files exist, the manifest is valid, the id matches the folder, every supported language has a locale file with `manifest.name`, and every table carries the prefix.
- **Need something the public APIs do not offer?** Add it to the platform first, in its own PR, then build the module on it. Never reach into the platform's internals.

## Tests

Unit tests live in `__tests__/` folders next to the code, as in the platform (`frontend/**/__tests__/*.test.tsx` runs in jsdom, `backend/**/__tests__/*.test.ts` and `shared/**/__tests__/*.test.ts` in Node). End-to-end tests for a module's page go in `e2e/`.

The platform has a test kit for each side, importable only from a module's `__tests__` (lint checks it; the Docker image leaves the kits out):

- `#platform/backend/testing`: `moduleTestStorage(moduleDir)` is an in-memory database with the module's migrations applied, for domain tests. `moduleTestApp(moduleDir)` is the real app with only this module loaded, for route tests with `supertest`; it also has the module's home tile, so `GET /api/tiles` shows its badge: it returns `{ app, storage, signIn }`, where `signIn(username)` creates the account on first use (so `ctx.accounts()` lists it) and returns its session cookie. `moduleTestApp(moduleDir, { today: () => '2026-04-01' })` fixes the module's `ctx.today()`; the function is read on every call, so a test can move to another day. Pass `moduleDir` as `path.resolve(import.meta.dirname, '<up to the module folder>')`.
- `#platform/frontend/testing`: `fakeApi({ 'GET /api/m/<id>/items': ok({ items }) })` stubs `fetch` (an unknown route answers 404) and records the calls (`callsTo('POST /api/m/<id>/items')`); `ok(body)` and `status(code)` build responses; `withProviders(element)` wraps a page or hook in the query client and a router. The module's text is loaded in tests, in English unless a test changes the language. For contrast checks, `THEME_PALETTES` gives `[name, palette]` per theme, day first: the panel over a dark scene is `tokenOver(palette, 'dex-glass', [0, 0, 0])`, a text colour is `tokenColour(palette, 'dex-ink')`, `colourOver(colour, alpha, background)` lays any colour over another, and `contrastRatio(text, panel)` gives the WCAG ratio.

## Checklist

1. `src/modules/<id>/manifest.ts` and `frontend/index.tsx`, plus `backend/` if the module has endpoints or data.
2. Tables prefixed with `<id_snake>_`, created by the module's own migrations.
3. Text in `frontend/locales/en.ts` and a file for every other supported language (`pl.ts`), starting with `manifest.name`, with `frontend/locales/index.ts` for the module's `useText`.
4. Unit tests next to the code, and an e2e test for the page (it runs on desktop and at both phone widths).
5. `npm run fix`, then `npm run verify` and `npm run test:e2e`.
6. No change in `src/platform/`. If one is needed, it comes first, in its own PR.
