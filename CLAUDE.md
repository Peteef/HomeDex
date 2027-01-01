# HomeDex

A private, Pokémon-themed mission control for a household: a greeting, quick-find and a grid of tiles that open links or modules, used by a few accounts from PCs and iPhones on the home network. It is a platform first: modules are added over time, mostly by agents, so the core stays small, clear and easy to extend.

## Principles

- **Simple and lightweight.** No paid services. Prefer a popular, well-maintained library over your own code, and justify every new dependency in the PR. It is also a learning project, so prefer mainstream tools.
- **Modular.** Adding a module never edits the core.
- **Private.** Never exposed publicly. No registration; accounts come from the CLI.
- **Native on every device.** Phone and desktop matter equally. Give each a UI that feels native to it, with separate components or pages where the layouts differ, never one layout squeezed or stretched.

## Commands

- `npm run dev`: Vite on 5173 (open this one, also from a phone on the LAN) and the backend on 3000, both reloading. It creates the development test user from `.env.development` when there are no accounts.
- `npm run fix`: Prettier and ESLint auto-fix. `npm run verify`: typecheck, lint, format check, unit tests and build, as in CI.
- `npm test`: Vitest. `npm run test:e2e`: Playwright against the production build, on desktop Chrome and Safari and at two phone widths; WebKit stands in for Safari. First run: `npx playwright install webkit chromium`.
- `npm run build` and `npm start`: the production build and server.
- `npm run users -- <command>`: the accounts CLI. `npm run dev-data -- seed | wipe`: the modules' mock data in the local database.

## Done means

Before opening a pull request:

- `npm run fix`, then `npm run verify` and `npm run test:e2e` pass.
- New behavior has tests, and no check was disabled or weakened.
- UI changes are checked on desktop (Chrome and Safari) and at 375 and 402 pt wide, in the day and the night theme.
- The diff has no secrets, personal data or local paths.
- Names follow the rules below, and the docs are current (see Working practices).

## Read more

- `src/modules/README.md`: the module guide. Read it before any module work; everything in this file applies to modules too.
- `docs/releases.md`: release labels, versions and the release notes format.
- `docs/dependabot.md`: which Dependabot pull requests an agent may merge, and how it checks them.
- `README.md`: running, configuring and developing HomeDex, for humans; it lists the dev parameters and the accounts CLI.
- `/init-epic <draft PRD>` (`.claude/skills/init-epic/`): turns a draft into an agreed PRD, an epic branch with its draft PR, and a plan of one task per PR. Planning docs live outside the repository; the owner provides them.
- `/implement-epic <plan overview>` (`.claude/skills/implement-epic/`): runs that plan as an orchestrator: one executor session per task, independent review agents before the owner's review, and a merge only after the owner accepts.

## Tech

The current stack, not a limit: when a task needs something it lacks, look for a library first.

- TypeScript strict with `erasableSyntaxOnly`, on the Node.js LTS in `.nvmrc`. The backend runs `.ts` directly through Node's type stripping, with no build step, so relative imports end in `.ts` (the typecheck enforces the rest). Calendar dates use the built-in `Temporal`, in server code only, since not every browser has it.
- Frontend: React, Vite, React Router, TanStack Query, Tailwind CSS 4, Recharts, `lucide-react`, `i18next` with `react-i18next`, Papa Parse (CSV). Backend: Express. `zod` validates config, requests and manifests. Storage: SQLite (`better-sqlite3`) behind a thin storage layer. Tooling: Prettier, ESLint, Vitest, Playwright, Husky with lint-staged, GitHub Actions.
- One npm package; modules are folders. `dependencies` holds only what the server imports at run time; libraries only the browser bundle uses are `devDependencies`, so the Docker image stays small.
- Dependabot opens the version bumps; the comments in `.github/dependabot.yml` say which ones go by hand and what moves with them. A daily scheduled task merges the safe ones and gives the rest to the owner (`docs/dependabot.md`).

## Structure

```
src/platform/          the core
  frontend/            components/, pages/, features/, lib/, locales/, app skeleton, public-api/
  backend/             domain/, routes/, infrastructure/, public-api/
  shared/              code both sides use; imports neither side
src/modules/<id>/      one module, laid out like the platform
e2e/                   Playwright tests
tests/                 tests of the repository itself (lint boundaries, module contract, dev proxy, Docker smoke test)
scripts/               development and CI scripts, left out of the Docker image
docs/                  releases.md
assets/                scene, module and partner art, loaded at runtime from ASSETS_DIR
```

### Platform and modules

- Public APIs are the `imports` aliases `#platform/backend`, `#platform/frontend` and `#platform/shared` (each a `public-api/index.ts`). Modules use the platform only through them and never import each other. The platform finds modules through their manifests and never imports one by name.
- A public API grows only when a module needs something: in its own platform PR before the module PR, never in advance. Changing an existing export is its own PR too.
- Removing or disabling a module is one action (delete its folder or set `enabled: false`), and its data stays.

### Backend

- `domain/<name>/`: the logic of one area behind an `index.ts` (service factory, its interface, models), with repositories and helpers in `internal/`. `domain/services.ts` wires the domains for the server and the CLI. Domains reach infrastructure only through `infrastructure/storage/index.ts`. Add a new domain to `DOMAINS` in `eslint.config.js`.
- `routes/`: one thin file per resource (validate, call a service, shape the response), so the framework can be swapped.
- `infrastructure/`: Express plumbing, storage and migrations, the module loader, config, logger, CLI, the clock (the household's today), `app.ts`, `main.ts`.
- Factories are named after what they build (`accountsService()`), define small single-purpose functions and end with `return { create, list }` of function references.
- Expected failures are `Error` subclasses (`AccountError`), caught at the edge (route, CLI, `main.ts`). Optional input is `field?: T`; a stored value that can be empty is `T | null`.
- All SQL lives in repositories. **A merged migration is final:** never edit it; add a new one.

### Frontend (`src/platform/frontend/`)

- `components/<name>/`: generic, pure components. Everything comes through props: no fetching, business logic or global state (local UI state is fine; `useText()` is the one exception).
- `pages/<name>/`: one screen. The page component at its base owns the logic (no container layer), its own pure components go in `components/`, its other code in `internal/`. A component two pages need moves to `components/`, logic two pages need to a feature.
- `features/<name>/` (logic of one area: hooks, data access, state) and `lib/<name>/` (generic utilities, such as the `http` client) are used only through their `index.ts`, with private files in `internal/`. Add a new one to `FRONTEND_FEATURES` or `FRONTEND_LIBS` in `eslint.config.js`.
- The app skeleton sits at the base (`App.tsx`, `AppLayout.tsx`, `RequireAuth.tsx`, `routes.ts`, ...). A 401 from any request ends the session and sends the user to the login page, so data hooks don't handle it.
- UI that belongs to one module stays in that module.
- A development-only override is a dev parameter (`?dev-<name>=`): declare it with `devParam()` from `lib/dev` next to the code that reads it, and list it in the README. `lib/dev` holds only the machinery.

## Code style

- Code documents itself. Comment only what the code cannot say (a hidden constraint, a workaround, surprising behavior, a non-obvious decision), and remove redundant comments on sight. Comments never cite PRDs, requirement ids or task numbers; those belong in the PR. Test section markers are the exception.
- Name your own paths, defaults, file names, ports and messages as constants. Library-defined names, route paths in `routes/` and expected values in tests stay literal. HTTP status codes come from `shared/http/status.ts`, imported by name (`BAD_REQUEST`).
- Leave an optional key out; never set it to `undefined`. Use `includeIf`, `valueIf`, `definedProps`, `lookup` and `applyIfNotNull` from `#platform/shared` (examples in the module guide) instead of ternaries. Keep a ternary only when the value needs the condition to narrow its type, is built by calling a function on an optional value, or is `null` while its source value is not `null`.
- Types stay in the file that owns them. Model types shared within a folder go to its `types.ts`, error classes to `errors.ts`; prop types stay with their component. No global `types.ts`.
- Inline only a function with a one-statement body (a JSX handler, a callback argument); anything longer becomes a named `const` (`onChange={pick}`). Exceptions at any length: route handlers in `routes/`, React hook bodies, `new Promise` executors, `db.transaction` bodies and test callbacks.
- Immutable by default: `toSorted`, `map`, `filter`, `flatMap`, not `sort`, `push` or a `Map` filled in a loop. Mutation needs a stated reason, such as performance or a library API.
- No mode props or optional callbacks that switch a component or hook between variants: share the common part and give each variant its own component. One component per file, empty states included. Name complex conditions or return early.
- Lint and `npm run fix` handle formatting and the rest of the style.

## Tests

- Unit tests live in a `__tests__/` folder next to the code, named `*.test.ts(x)`.
- Every file with logic has its own tests, `internal/` included (repositories, API wrappers, hooks, page components). Coverage from a higher layer does not count. Pure types, barrels and locale files need none.
- Checking changed behavior by hand means a test is missing: write it. Check by hand only what tests cannot reach, such as a real device.
- Tests never shape production code: export nothing only for a test, test through what a file already exports, and write expected values literally.
- `describe` names the unit (nested per function when a file tests several); `it('should X when Y')`. Mark sections with `// Given`, `// When`, `// Then`, joined (`// When / Then`) or skipped when empty.

## UI and text

- Functional elements sit in a translucent panel over a layered background scene. Text contrast is at least 4.5:1 on any background, and touch targets are at least 44 pt, from a minimum width and height (`min-h-11 min-w-11`), never from text and padding alone, because the font differs per device.
- Colors, radii and fonts come from the `@theme` tokens in `index.css` (system fonts only), never raw values such as `bg-white`, so every component follows every theme.
- The `@theme` tokens are the day theme. Another theme is a `:root[data-theme='<name>']` block in `index.css` that overrides some of them, its name in `Theme` (`lib/theme`) and its art in `sceneLayers.ts`. The time-of-day schedule picks the theme, and the contrast test checks each block.
- Scene, module and partner art load only from `ASSETS_DIR`; PWA icons live in `public/`. Animation is optional and respects reduced motion.
- Desktop is the default and has a plain name; a phone-only variant gets the prefix `Mobile` (`TabList` and `MobileTabBar`).
- Pokémon wording: Dex numbers ("No. 001", the place in the sorted list, not stored) and "Dex" for the tiles; pinned tiles come first, with no name of their own.
- All UI text lives in TypeScript locale files, one per language: `platform/frontend/locales/` (namespace `platform`) and each module's `frontend/locales/` (namespace = module id). Keys follow the folders, and `common.<kind>` holds only text two or more places share with the same meaning. Read text with `useText('<section>')`; the module guide's Text section shows the layout.
- English is the source language and types the others (`as const satisfies Translation<typeof en>`). Other languages (today Polish) read naturally, not word for word, and avoid gendered forms. A new language needs its code in `LANGUAGE_CODES` (`shared/i18n/languages.ts`), its flag in `lib/i18n/languages.ts`, and its files.
- User data (usernames, tile text) and the brand are not translated. The backend stays English: the UI never shows an API error text, only its own translated message.

## Security and privacy

- Never commit user data or secrets: `data/`, `.env`, SQLite files, password hashes, personal links, tokens. Only `.env.example`, with fake values, is committed. Check `git status` before every commit.
- The repo is public: no absolute local paths, machine names or personal details in files, comments or commit messages. Tests, fixtures and examples use fake data.
- Accounts come only from the CLI. The development test user is the only automatic account, and the server refuses to start in production when any `DEV_*` variable is set.
- Without a session, the login page lists active usernames and their partners; the session lives in the `HttpOnly` cookie. Keep only the last username and the language in `localStorage`. Tab data goes in `sessionStorage`, which the platform clears at sign-in and sign-out.
- No home-made crypto: passwords are salted hashes from a vetted algorithm. Session cookies are `HttpOnly`, `SameSite`, and `Secure` with HTTPS.
- Dev and prod differ only through configuration. HTTPS-only headers (HSTS, `upgrade-insecure-requests`) follow `COOKIE_SECURE`, because they break plain HTTP in Safari.
- Nothing is fetched from external sites at runtime; icons come from the built-in set.

## Git and pull requests

- Every change is a pull request from a branch. **Never commit or push to `master`, and never merge** unless the owner asks or `docs/dependabot.md` allows it: the owner reviews and merges, and agents use the owner's account. Required checks: `verify`, `e2e`, `secrets`, `docker`, `release-notes`.
- Branches: `<type>/<short-kebab-description>` with `feature/`, `fix/`, `chore/`, `docs/`, `refactor/`, `test/`, `ci/` or `epic/`. An `epic/` branch builds up a bigger feature: its PRs target it, and its own PR into `master` lists them.
- Always rebase, never back-merge: a branch catches up with its base (`master` or an epic) by `git rebase` and `git push --force-with-lease`.
- The pre-commit hook formats and lints the staged files; never skip it with `--no-verify`.
- Commit messages and PR titles: `[<model name>] Imperative summary`, such as `[Claude Opus 5.5] Add the calendar view`, about 70 characters. Merges are squash merges, so the PR title becomes the commit on `master`.
- Anything posted on GitHub (descriptions, comments, review replies) starts with `**🤖 [<model name>]**` on its own line, then a blank line.
- Every PR into `master` has exactly one `release:*` label: `release:minor` on `epic/` branches and for a change worth showing, otherwise `release:patch`; `release:major` only when the owner asks. A minor or major PR fills its `## Release notes` section (`docs/releases.md`).
- One cohesive purpose per PR, with a short description of what changed, why and how it was tested. Split very large PRs. Use a draft PR for unfinished work. Address every review comment by fixing it or explaining why not.

## Working practices

- When this file does not cover something, follow the codebase's conventions. Ask the owner only as a last resort; never guess. Do not build beyond what was asked.
- Keep docs current in the same PR: this file, `README.md`, `src/modules/README.md`, `docs/releases.md`, `.github/pull_request_template.md`, the init-epic and implement-epic templates, `.env.example` and `compose.yaml`.
- Keep this file short: one line per rule, nothing that lint or tooling enforces, and no detail that has a home in another doc.
