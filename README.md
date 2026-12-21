# HomeDex

[![Version](https://img.shields.io/github/v/tag/Peteef/HomeDex?sort=semver&label=version)](https://github.com/Peteef/HomeDex/tags)
[![CI](https://img.shields.io/github/actions/workflow/status/Peteef/HomeDex/ci.yml?branch=master&event=push&label=CI)](https://github.com/Peteef/HomeDex/actions/workflows/ci.yml?query=branch%3Amaster)
![Docker amd64 and arm64](https://img.shields.io/badge/Docker-amd64%20%7C%20arm64-2496ED?logo=docker&logoColor=white)

**A Pokémon-themed mission control for home and personal life.**

HomeDex is a self-hosted web app that gathers a household's everyday tools in one place. Each person signs in to their Dex, a home screen of tiles: saved links that open any page on the web, and modules, small apps built into HomeDex. Frequently used tiles are pinned to the top, and quick-find opens any of them in a few keystrokes, on a computer or a phone.

HomeDex is a personal project, built for my own household and run on the home network, never on the public internet.

## Features

- **The Dex:** a greeting, quick-find and one grid of numbered tiles, with your pinned tiles first.
- **Day and night:** the scene and colors follow the time of day, and the greeting follows the part of the day.
- **Link tiles:** add, edit and delete them from the Dex. Each one is shared with everyone or visible only to you.
- **Modules:** small built-in apps that live behind a tile. A module's tile can show a count of what needs attention, such as the plants to water today. There are two so far:
  - **Shopping list:** one list shared by the household.
  - **Plant Assistant:** the household's plants, with photos, tags and a summer and a winter watering interval; the plants to water today, with undo and postpone; and a watering calendar.
- **Partner Pokémon:** the profile button shows your partner, a numbered picture from the assets folder, or your initial when you have none. The button's popup lets you choose another partner or sign out, and the login tiles show each account's partner.
- **Quick-find:** type a few letters and press Enter to open the best match. Case and accents are ignored, so "lodz" finds "Łódź".
- **Two languages:** English and Polish, chosen per device. Tile titles and descriptions can be written in each language.
- **At home on every device:** built to feel native on a phone and on a desktop, and installable on the iPhone home screen.
- **Private by design:** accounts are created from the command line, there is no sign-up, and nothing is loaded from outside sites.

## Running HomeDex

HomeDex runs as one Docker container that serves both the app and its API. Its data lives in a `data/` folder next to it.

### Requirements

Any computer or server with [Docker](https://docs.docker.com/get-docker/) and Docker Compose.

### Install

Create a folder for HomeDex and download the Compose file and the example settings:

```bash
mkdir homedex && cd homedex
curl -fsSLO https://raw.githubusercontent.com/Peteef/HomeDex/master/compose.yaml
curl -fsSL -o .env https://raw.githubusercontent.com/Peteef/HomeDex/master/.env.example
chmod 600 .env
mkdir data
```

Open `.env` and set `TZ` to your time zone; the example has `Europe/Warsaw`. The other settings can stay as they are (see [Configuration](#configuration)).

On Linux, the container runs as user 1000, so give it the data folder: `sudo chown 1000:1000 data`. Docker Desktop does not need this.

Start it:

```bash
docker compose pull
docker compose up -d
```

Then [create the first account](#manage-accounts) and open `http://localhost:3000`.

### Manage accounts

There is no registration. Create an account for each person; it asks for a username and a hidden password of at least 8 characters:

```bash
docker compose exec homedex node src/platform/backend/infrastructure/cli/users.ts create
```

The same command takes other commands in place of `create`:

| Command              | What it does                                                                                                                 |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `list`               | Lists active accounts; `list --all` includes archived ones                                                                   |
| `edit <username>`    | Asks for a new username and a new password; leave one empty to keep it. A new password signs that person out on every device |
| `archive <username>` | Blocks an account from signing in and signs it out everywhere, but keeps its data                                            |
| `restore <username>` | Lets an archived account sign in again                                                                                       |

`archive` asks for a confirmation; `--yes` skips it. For scripts, pipe the password in: `printf '%s' "$PASSWORD" | docker compose exec -T homedex node src/platform/backend/infrastructure/cli/users.ts create <username>`. A `--password` option also works, but the password then stays in the shell history.

### Use it on your phone

1. Connect the phone to the same Wi-Fi as the computer running HomeDex.
2. Find the computer's local address, for example in your Wi-Fi settings, with `ipconfig getifaddr en0` on a Mac, or with `hostname -I` on Linux. A fixed address for it in your router's settings keeps the link working.
3. Open `http://<address>:3000` in Safari. If the computer asks whether to allow incoming connections, allow them.
4. Tap **Share**, then **Add to Home Screen**. HomeDex then opens full screen with its own icon.

### HTTPS and remote access

Out of the box, HomeDex runs over plain HTTP on the home network. For HTTPS, or to reach it from outside the home without opening it to the internet, put a reverse proxy in front of it, such as Tailscale Serve or Caddy. Then set `COOKIE_SECURE=true` and `TRUST_PROXY=1` in `.env` and run `docker compose up -d`.

### Upgrade

Back up first (see below), then:

```bash
docker compose pull
docker compose up -d
```

If `.env` pins a version with `HOMEDEX_VERSION`, change it to the new one first, such as `1.5.0` (without the `v` of the Git tag). [Releases](https://github.com/Peteef/HomeDex/releases) list what changed.

Database changes are applied automatically when the new version starts, and they only go forward. To roll back, restore the backup and set `HOMEDEX_VERSION` to the previous version.

### Back up and restore

Everything HomeDex stores is in `data/`. Stop the container so the database is written out completely, copy the folder, and start again:

```bash
docker compose stop
mkdir -p backups && cp -R data "backups/data-$(date +%F)"
docker compose start
```

Keep `.env` with the backups, and a copy away from this computer. To restore, run `docker compose down`, replace `data/` with a copy (on Linux, owned by user 1000 again), and run `docker compose up -d`. Scheduled backups are not built in yet.

### Troubleshooting

- **It does not start:** `docker compose logs homedex` shows why, such as a setting with a wrong value. `docker compose ps` shows whether it is healthy.
- **"Permission denied" in the logs on Linux:** the data folder is not owned by user 1000; run `sudo chown -R 1000:1000 data`.
- **Signing in does nothing, or Safari shows a blank page:** `COOKIE_SECURE=true` over plain HTTP. Set it to `false`, or serve HomeDex over HTTPS.
- **Port 3000 is taken:** change the `ports` mapping in `compose.yaml`, such as `'8080:3000'` for port 8080.

## Configuration

Settings come from environment variables, read from `.env`; `.env.example` lists them. With Docker Compose, `compose.yaml` fixes `DATA_DIR`, `HOST` and `PORT`: the data is always in `data/` next to `compose.yaml`, and the port is changed in its `ports` mapping.

| Variable           | Default                           | Meaning                                                                                        |
| ------------------ | --------------------------------- | ---------------------------------------------------------------------------------------------- |
| `TZ`               | the server's zone (UTC in Docker) | The household's time zone (IANA name, such as `Europe/Warsaw`); "today" starts at its midnight |
| `COOKIE_SECURE`    | `false`                           | `true` only behind HTTPS (see [HTTPS and remote access](#https-and-remote-access))             |
| `TRUST_PROXY`      | `0`                               | How many reverse proxies sit in front (`0` for none). Never more than the real number          |
| `SESSION_TTL_DAYS` | `365`                             | How long a device stays signed in without being used                                           |
| `HOMEDEX_VERSION`  | `latest`                          | Docker Compose only: the image tag to run, such as `1.5.0` or `pr-<number>` for a preview      |
| `PORT`             | `3000`                            | Port the server listens on                                                                     |
| `HOST`             | `0.0.0.0`                         | Address to listen on (all interfaces, so phones can connect)                                   |
| `DATA_DIR`         | `./data`                          | Where HomeDex keeps its data, the SQLite database included                                     |
| `ASSETS_DIR`       | `./assets`                        | Folder with the background, module and partner art                                             |

## Development

You need [nvm](https://github.com/nvm-sh/nvm) (or another way to get the Node.js version in `.nvmrc`) and npm.

```bash
nvm use
npm install
npm run dev
```

Open http://localhost:5173. To try it on a phone, open the "Network" address that Vite prints, on the same Wi-Fi.

### Commands

| Command                 | What it does                                                                                        |
| ----------------------- | --------------------------------------------------------------------------------------------------- |
| `npm run dev`           | Vite on port 5173 and the backend on port 3000, both reload on changes                              |
| `npm run build`         | Builds the UI into `dist/web`                                                                       |
| `npm start`             | Production server on port 3000: the API plus the built UI                                           |
| `npm test`              | Unit tests                                                                                          |
| `npm run test:coverage` | Unit tests with a coverage report in `coverage/`                                                    |
| `npm run test:e2e`      | End-to-end tests against the production build (first run: `npx playwright install webkit chromium`) |
| `npm run users --`      | The accounts CLI, as in [Manage accounts](#manage-accounts) (`npm run users -- create`)             |
| `npm run dev-data --`   | Adds or wipes mock data (see below)                                                                 |
| `npm run fix`           | Formats and auto-fixes everything                                                                   |
| `npm run verify`        | Typecheck, lint, format check, unit tests and build. CI runs the same                               |

### Development test user

To get an account automatically after wiping `data/`, create a `.env.development` file (git-ignored) with a username and password of your choice (at least 8 characters):

```ini
DEV_USERNAME=<username>
DEV_PASSWORD=<password>
```

`npm run dev` then creates this user when the database has no accounts at all, and does nothing otherwise. Only `npm run dev` reads this file. The server refuses to start in production when any variable starting with `DEV_` is set.

### Mock data

To fill the app with realistic data without typing it in:

```bash
npm run dev-data -- seed
npm run dev-data -- wipe
npm run dev-data -- wipe --all
```

`seed` adds every module's mock data, with dates relative to today, and replaces the mock data of an earlier `seed`. It needs an account, such as the development test user. `wipe` removes the mock data, even if someone changed it, and keeps everything else. `wipe --all` deletes all data of the modules after a confirmation (`--yes` skips it). `--module <id>` limits any of them to one module. Accounts, sessions and tiles are never touched, and production databases are refused. The server may keep running; reload the page to see the change.

### Dev parameters

During `npm run dev`, URL parameters starting with `dev-` override parts of the app, so you can check them without waiting for the real state. A value stays for the browser tab until you set the parameter empty (`?dev-hour=`), reset all of them with `?dev-reset`, sign in or out, or close the tab. The browser console says which ones are on. Production builds ignore them.

| Parameter        | What it does                                                                            |
| ---------------- | --------------------------------------------------------------------------------------- |
| `?dev-hour=0…23` | Acts as if it were that full hour: the theme (scene and colors) and the greeting follow |

For example, open http://localhost:5173/?dev-hour=22 to see the night theme.

### Run your build in Docker

To run your own changes the way the server does, build the image from the clone:

```bash
docker compose up -d --build
```

Settings go in `.env` in the clone (git-ignored), and the container uses the clone's `data/` folder, the same one `npm run dev` uses. To upgrade it, back up, then run `git pull` and `docker compose up -d --build`. The build replaces the local `latest` image, so a later `docker compose pull` brings back the published one.

### Project layout

```text
src/
  platform/    the core: server, app shell, shared UI (frontend/, backend/ and shared/)
  modules/     one folder per module, each with its own UI, API and data
e2e/           end-to-end tests
tests/         tests of the repository itself
scripts/       development and CI scripts
docs/          project documentation
assets/        background, module and partner art, loaded at runtime from ASSETS_DIR
```

Unit tests sit in `__tests__/` folders next to the code they test.

A module is a folder in `src/modules/` with its own pages, API and data. The platform finds it on its own, and removing it means deleting the folder. The guide is in [src/modules/README.md](src/modules/README.md).

Art lives in `assets/`: the scene in `assets/scene/`, a module's art in `assets/modules/<id>/`. Both are committed, and the Docker build copies `assets/` into the image, so the server shows them with no extra step. The server serves a module's art at `/media/modules/<id>/`.

While a module's page is open, the scene shows the module's own `assets/modules/<id>/scene/day/background.webp` or `scene/night/background.webp` for the current theme, when the file exists, and the normal scene otherwise. Give it the same size and layout as the normal scene's backgrounds (1408 × 768 px), so it is cropped and panned the same way.

The partner art folder `assets/partners/` is the list of partners: each art file there is one partner a user can choose, served at `/media/partners/`. Name a file `partner-NN.webp` in lowercase, with the partner's number in two digits, or more digits only from 100, and no extra leading zeros: `partner-01.webp`, `partner-12.webp`, `partner-120.webp`. Any other name, such as `partner-1.webp`, `partner-001.webp` or `Partner-01.webp`, is ignored. Only regular files count: a folder or a symbolic link is ignored. Make it square, at least 192 × 192 px, with a transparent background. A new file is offered at once, with no restart. When a file is removed, its partner is shown nowhere, and it comes back with the file.

### Workflow

Every change is a pull request from a branch; a Git hook formats and lints the staged files on every commit, and `npm run fix` then `npm run verify` must pass before a pull request. Each merge to `master` is released as a new version and image: [docs/releases.md](docs/releases.md) explains how.

## Contributing

HomeDex is a personal project that I develop on my own. Thank you for your interest, but contributions are not needed at the moment. If you spot something odd, feel free to open an issue.

## Disclaimer

HomeDex is a non-commercial fan project. Pokémon is a trademark of Nintendo, Creatures Inc. and GAME FREAK inc. HomeDex is not affiliated with or endorsed by them.

---

Created by Peteef, 2026.\
よろしくお願いします!
