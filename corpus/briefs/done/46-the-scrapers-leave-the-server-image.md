# Brief 46: The scrapers leave the server image, and Chromium with them

**Depends on:** 43 and 45.
**Builder:** Opus (a third npm project, the build and the image).
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Filed 2026-12-02 from the owner's answer on the Saved tab; design record:
[wiki/rethink-2026-12.md](../../wiki/rethink-2026-12.md).

## Context

The owner, 2026-12-02: "make it like a read-only website if this is a better and easier approach." Asked about the Saved
tab, the owner answered "Star instead (Recommended)", which includes letting Chromium leave the server image.

After 43 and 45 nothing on the server scrapes, yet the API still carries it:

- `api/src/adapters/`, `api/src/scrape/` (left out of the build since brief 38), and `lib/fetch.ts`, `lib/normalize.ts`,
  `lib/playwright.ts` and `lib/url.ts`, which only the adapters and `server.ts`'s browser calls use once Saved is gone
  (grep on 2026-12-02);
- `cheerio` and `playwright` in [api/package.json](../../../api/package.json), with a `postinstall` that downloads
  Chromium;
- [db/index.ts](../../../api/src/db/index.ts) seeding the sources from the adapter registry;
- the [Dockerfile](../../../infrastructure/Dockerfile)'s `prod` stage installing Chromium's headless shell, checking it
  launches, and setting `CHROMIUM_DISABLE_DEV_SHM`.

Its Chromium layers are shared with newspapper and gazette, so the box keeps them for those two; ro-housing stops
needing them.

## Decisions

All settled. None of them is open.

- **A third npm project, `scraper/`**, beside `api/` and `web/`, with its own lockfile: `cheerio` and `playwright` at
  the versions `api/` pins now, `tsx`, `typescript`, `vitest`, the house tsconfig flags written out as `api/` does. The
  adapters, the scrape command, the four libs and their tests move there with `git mv`; `loadRefreshConfig()` moves to
  `scraper/src/config.ts`. The root's `npm run refresh` calls `--prefix scraper`.
- **The API** loses `cheerio`, `playwright` and the `postinstall`; `server.ts` loses the browser calls; `config.ts`
  loses `chromiumDisableDevShm`. `db/index.ts` stops seeding sources from the registry (since brief 37 an import makes
  a source's row), so `DEFAULT_ENABLED` and the `user_version` 1 block go.
- **The image** keeps its deps and build stages; `prod` drops the Chromium install, the launch check and
  `CHROMIUM_DISABLE_DEV_SHM`, keeps `MALLOC_ARENA_MAX=2`, and its description label stops naming scrapers.
- **The checks.** `npm run check` and `check:fast` cover `scraper/` (typecheck, lint, format, knip, tests). It is
  neither a server nor a web root, so `scripts/conventions.json` leaves it out of those lists (a server root must have
  an `app.ts`).
- **The builder can't build images** (its hooks forbid it); the owner's deploy builds and checks the image.

## Files you OWN

- `scraper/` (new), `api/src/adapters/`, `api/src/scrape/` and the four libs with their tests (moved),
  `api/package.json`, `api/package-lock.json`, `api/src/server.ts`, `api/src/config.ts` and its test,
  `api/src/db/index.ts` and its tests, `api/knip.config.js`, `infrastructure/Dockerfile`
- the root `package.json`, `scripts/check.mjs`, `scripts/check-fast.mjs`, `scripts/conventions.json`,
  `.dependency-cruiser.cjs` if it names roots, the root `CLAUDE.md` ("Two separate npm projects" becomes three)
- `docs/architecture.md`, `docs/getting-started.md`, `docs/testing.md`, `docs/decisions.md`, `docs/owner-setup.md`,
  `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- `web/`, the import and listings features, other repos.

## Steps

1. Make `scraper/` and move the code with `git mv`, so history follows. Fix the imports; run its tests.
2. Trim the API and its lockfile (`npm uninstall` in `api/`).
3. The Dockerfile.
4. The root scripts, the conventions file, the root `CLAUDE.md`, the docs.

## Acceptance

- [ ] `npm run check` exits 0 across the three projects.
- [ ] `npm run refresh -- --from <a fixture file>` works from the root against a dev API, as in brief 38.
- [ ] `api/package.json` names neither `cheerio` nor `playwright`; `grep -rn playwright api/src infrastructure` finds
      nothing.
- [ ] `bash corpus/lint.sh` passes.

## Owner steps

- In the ro-housing checkout: `npm ci --prefix scraper` (it downloads Chromium for the command).
- `node cli.ts ro-housing server` from vps-deploy (the image changes). Then the health check passes, and
  `docker stats` on the box shows the API's memory with no Chromium.
- Then vps-deploy brief 54 updates the stack's description and the runbooks.

## Owner decisions

- Answered 2026-12-02 (owner): "Star instead (Recommended)", which lets Chromium leave the server image. The third
  project, the moved files and the image are the controller's calls.

## Outcome (2026-12-09)

Built as briefed, with the controller's approval for the edits beyond the owned list (below). The first run stopped
before any change: dropping the source seed broke 20 API tests that relied on the seeded rows, two of the files in the
listings feature this brief protects. The controller approved the fix the same day.

`scraper/` is the third npm project. The adapters, `scrape/` and `lib/fetch.ts`, `url.ts`, `normalize.ts` and
`playwright.ts` moved there with `git mv`, with their tests. `scraper/src/config.ts` holds `loadRefreshConfig()` and
`invocationDir()`, and the lockfile started as a copy of api's, so the transitive versions stay the ones api/ pinned.

- `run.test.ts` still posts to the API's real import route. It imports `buildApp`, `loadConfig` and the database from
  `api/src/`, so the scraper's tests need `api/`'s packages installed too.
- `scraper/tsconfig.json` is api's without `rootDir`, which refuses those files. The scraper never emits, so the flag
  had nothing to do.
- `zod` is a scraper dependency, as `run.ts` and `post.ts` use it.

The API lost cheerio, Playwright, the Chromium postinstall, its refresh script, the browser calls in `server.ts`, the
refresh settings and `chromiumDisableDevShm` in `config.ts`, and the seeding in `db/index.ts` (`DEFAULT_ENABLED`,
`seedSources()`, the `user_version` 1 block). The image's prod stage dropped the Chromium install with its apt
libraries, the launch check, `PLAYWRIGHT_BROWSERS_PATH` and `CHROMIUM_DISABLE_DEV_SHM`. It keeps `MALLOC_ARENA_MAX=2`
and the pinned base. Its label now reads "ro-housing API: the listings npm run refresh imports, a starred shortlist,
sign-in". The root scripts run `scraper/` in every check step, and `npm run refresh` calls `--prefix scraper`.

Beyond the owned list, each approved by the controller:

- The four test files that used the seeded rows insert the `sources` rows they use: `listings/store.test.ts`,
  `listings/routes.test.ts`, `sources/routes.test.ts` and `app.test.ts`.
- `defaults.test.ts` became "a fresh database has no source rows", seen failing on the old code. Its second test,
  which pins `user_version` 3, is my addition.
- `docs/images/demo-seed.mjs` adds its sources.
- The root `eslint.config.js` ignores `scraper/**`, and `.dockerignore` leaves `scraper` out.
- I repointed the stale paths in `docs/refresh.md`, `docs/adapters.md`, `docs/overview.md`, `README.md`,
  `corpus/routing.md` and `.claude/rules/api.md`, and added a line where a fact changed, such as
  `npm ci --prefix scraper` and the README's layout row.

`api/tsconfig.build.json` lost its `src/scrape` exclude. `scripts/check.mjs`, `scripts/check-fast.mjs`,
`scripts/conventions.json` and `api/knip.config.js` needed no change. `normalizeListingUrl()` and `siteOf()` moved with
`url.ts`; their only callers are still their tests.

**Ticket:** ro-housing-46 moved to Ready for deploy.
**Commits:** 17badf0, adf6513, 410b5a6, 3c3a27d, then this closeout.
**Checks run:**

- `npm run check` exits 0 across the three projects:
  - scraper: typecheck, lint, knip, dependency-cruiser and 147 tests;
  - api: 115 tests;
  - web: 135 tests.
  A first run had failed `format:check` on `api/tsconfig.build.json`; Prettier fixed it and the full gate ran again.
- From the root, `npm run refresh -- --from scraper/src/scrape/fixtures/sample-run.jsonl` against the dev API on a
  scratch database, with a made-up token: 7 listings new across three sources, then 0 new. The database held the
  listings and the three source rows the import made, and no others.
- `npm run build` in `api/` exits 0, with no scraper code in `dist/`.
- `api/package.json` names neither cheerio nor playwright, and `git grep -n playwright api/src infrastructure` finds
  nothing.
- `bash corpus/lint.sh`.

**Checks skipped:**

- The image build: local Docker builds fail here, and the owner's deploy builds and checks it.
- The scraper's `postinstall`: Playwright 1.60 wants Chromium 1223, which this machine doesn't have, so the installs
  used `--ignore-scripts`. The owner's `npm ci --prefix scraper` runs it.
- A run of `demo-seed.mjs`: syntax-checked and linted only.
- The rows on the dev web app's Listings tab: I read them from the database instead.

**Owner steps:**

1. In the ro-housing checkout, run `npm ci --prefix scraper`; it downloads Chromium for `npm run refresh`.
2. From vps-deploy, run `node cli.ts ro-housing server`. Then the health check passes, and `docker stats` on the box
   shows the API's memory with no Chromium.
3. Then vps-deploy brief 54 updates the stack's description and the runbooks.
