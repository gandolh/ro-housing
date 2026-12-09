# Architecture

## Repo layout

```
ro-housing/
  api/             Fastify backend. /api/sources, /api/listings, /api/import,
                   /api/health, and sign-in under /auth. vendor/ward/ holds the ward-auth library.
  scraper/         `npm run refresh`: the adapters, cheerio and Playwright's Chromium. It runs on the
                   owner's computer and never ships.
  web/             React + Vite frontend at /ro-housing/. Talks to the API at /ro-housing-api.
  infrastructure/  The container for the VPS: Dockerfile and docker-compose.yml.
  data/            SQLite file (ro-housing.db) lives here. Gitignored.
  docs/            This folder.
```

## Addresses and sign-in

The browser sees one origin. The web app is at `/ro-housing/` (Vite's `base`); every API call goes
to `/ro-housing-api/...`, which Vite's dev proxy (locally) or Caddy (on the VPS) forwards to the API
with the prefix stripped; the API strips it too when reached directly (`stripApiPrefix` in
`lib/api-prefix.ts`). Locally the API is on `127.0.0.1:3000`; in the container it is `0.0.0.0:8809`, published
on the box's loopback only ([owner-setup.md](owner-setup.md)).

Every request passes three guards before a route runs, in this order (`api/src/app.ts`, which registers the error handler first, then these):

1. **Host** (`plugins/host-guard.ts`): this machine's names, `HOST`, and `PUBLIC_ORIGIN`'s host, which Caddy
   passes through. Anything else is a rebound name: 403.
2. **Origin** (`plugins/origin-guard.ts`): no `Origin`, the Vite dev origins (or `WEB_ORIGINS`) and
   `PUBLIC_ORIGIN`. Another website: 403.
3. **Session** (`plugins/auth.ts`, the vendored ward-auth plugin): every `/api` route but `GET /api/health` needs the
   `ro_housing_session` cookie (HttpOnly, path `/ro-housing-api`); without it, 401. Sign-in is
   `POST /auth/login` with a local account made by `npm run seed`, or "Sign in with Ward" when the
   `WARD_OIDC_*` settings are set. No sign-up route, no rename. A session may write. One exception:
   `POST /api/import` skips the session when its `Authorization: Bearer` matches `RO_HOUSING_IMPORT_TOKEN`
   ([The import](#the-import)); the token opens no other route.

The accounts and sessions are ward-auth's own `auth_*` tables in the app's SQLite file. In the
browser, `AuthGate.tsx` shows the login page until the session hook says signed in; any API call
answered 401 makes it ask again. `/ro-housing/login` and `/ro-housing/account` are addresses (the
account one opens a dialog over the app, so the search on screen survives). Since brief 45 (2026-12-05) the app is one
screen, Listings, with no tabs.

Three independent npm packages, each with its own lockfile: `api/`, `web/` and, since brief 46 (2026-12-09), `scraper/`. No workspaces — `npm install` and `npm run dev` happen separately in each. Intentional: keeps the moving parts minimal for a personal project, and keeps cheerio, Playwright and Chromium out of the server's package and image. The repo root has a `package.json` too, but it only holds the house-style tools and the scripts that run the three packages (`npm run check`); it is not a workspace root and nothing is built from it.

## Refreshing from the owner's computer

The only way listings come in since brief 43 (2026-12-05), which removed the server's Refresh button,
`POST /api/refresh` and the Sources tab. `npm run refresh` at the repo root runs `scraper/src/scrape/refresh.ts` with tsx ([refresh.md](refresh.md) has the
flags, the output and the runbook Claude Code follows).

```
loadRefreshConfig(): RO_HOUSING_URL and RO_HOUSING_IMPORT_TOKEN from the environment,
   else ~/.config/ro-housing/env, else http://127.0.0.1:3000 and no token (never the repo's .env)
        │
        ▼
scraper/src/scrape/sources.json: [{ id, url }] in run order, each id checked against adapters/index.ts
        │
        ▼
For each source, one after the other (run.ts):
   adapter.scrape(url, signal) → ScrapedListing[]; a throw becomes { ok: false, error }
   POST <RO_HOUSING_URL>/api/import, one request per source (post.ts), complete when the paging loop ran out of new listings,
     text = raw.snippet; the first request waits up to 90 s (the API wakes), the others 30 s
   200 → a line "ok" or "EMPTY"; 400 or 413 → "REFUSED"; 401, 404, 5xx, no answer → stop, exit 3
        │
        ▼
The total, "5 ok, 1 empty, 1 failed."; exit 0, or 1 when a source failed, came back empty or was refused
```

`--dry-run` prints each run as a JSON line instead of posting it, and `--from <file>` posts such a file without
scraping. The command is its own package, `scraper/`, which the image never copies (brief 46, 2026-12-09); until then
it sat in `api/src/scrape/`, left out of the build.

## The import

`POST /api/import` is the way in for a refresh run on the owner's computer (the design record is
[corpus/wiki/rethink-2026-12.md](../corpus/wiki/rethink-2026-12.md); the rulings are in [decisions.md](decisions.md),
"Listings come in through an import"). It exists only when `RO_HOUSING_IMPORT_TOKEN` is set.

```
The owner's computer runs the adapters, one source at a time
        │
        ▼
POST /ro-housing-api/api/import      Authorization: Bearer <RO_HOUSING_IMPORT_TOKEN>
   { source: { id, displayName }, ok, complete, error?, listings: [{ sourceUid, url, title?, priceEur?,
     pricePlusVat?, rooms?, sqm?, location?, text?, raw? }] }
        │
        ├─ auth.ts: the bearer matches (SHA-256 of both, timingSafeEqual), so the session is skipped;
        │  else the session check answers 401
        ├─ the route's own onRequest checks the bearer again: 401 for a session without it
        ├─ bodyLimit 5 MB (413); the zod schema checks the shape (400)
        ▼
One transaction (features/import/store.ts):
   upsert the source row from the body (a new id gets its row, unticked)
   ok false → write last_run_at, last_run_ok = 0, and stop
   for each listing: skip it if its URL is not http or https or its id is empty;
     store a number out of range empty, cut long text; upsertListing()
   ok, complete and at least one stored → gone_at = now on this source's listings missing from the batch
   write last_run_at, last_run_ok = 1, last_run_count = the listings stored
        │
        ▼
Respond with { returned, inserted, updated, priceChanges, gone, skipped }
```

`GET /api/listings?q=&maxPrice=&rooms=1,2&source=&starred=1&sort=newest|priceAsc|priceDesc|ppsqmAsc` leaves gone rows out. SQL keeps
`gone_at IS NULL` and the source (with `starred=1` it keeps `starred_at IS NOT NULL` instead, so a starred gone listing shows, and each listing says `starred` and `gone`); `listListings()` in `features/listings/store.ts` matches the words (`fold()` in
`lib/fold.ts`, over the title, the location and the card text), the max price and the rooms (`4` means 4 or more) in
code, drops a row whose price or rooms is unknown under a filter, and sorts there, €/m² unknowns last.

`PUT` and `DELETE /api/listings/:id/star` set and clear `listings.starred_at` (204, or 404 for an unknown id). The import never writes the column.

## The Saved tab, Fetch details and Fill the gaps (gone)

Until brief 45 (2026-12-05) the Saved tab kept a shortlist of flats saved from a pasted link: Fetch details read one
listing page into a draft (a plain fetch, then Chromium, then five extractor layers), and Fill the gaps asked Wicket for
the empty fields. The star on Listings (brief 44) replaced the shortlist; the code, the routes under `/api/saved` and the
`WICKET_URL` and `WICKET_TOKEN` settings went. The `saved` table stays in a database made before then, unread
([Data model](#data-model)). Why: [decisions.md](decisions.md), "The Saved tab and Fill the gaps are dropped".

## Data model

Three tables, plus the sign-in tables. See `api/src/db/schema.sql` for the canonical version.

- **sources** — one row per source an import has named: the import makes the row for a source it doesn't know. Until brief 46 (2026-12-09) the rows were also seeded at boot from the adapter registry; a new database now has none until its first import. The `search_url` and `enabled` columns are left from the Sources tab, unread since brief 43 (no migration drops a column). Then the last-run audit fields: when, whether it worked, and (since 2026-11-04) `last_run_count`, how many listings a run that worked returned.
- **listings** — one row per (source_id, source_uid) pair. `source_uid` is whatever stable identifier we can extract from the source URL (numeric id, slug). `first_seen` and `last_seen` are unix-ms timestamps; `last_seen` only updates on a successful re-scrape. Since 2026-12-02 two more columns: `gone_at`, set when a complete import no longer saw the listing and cleared when it is seen again (nothing is deleted), and `card_text`, the card's text for the search, which the import sends as `text` (`npm run refresh` takes it from the adapter's snippet); a one-off backfill under `user_version` 2 filled it from `raw_json`'s `snippet`. Under `user_version` 3 (2026-12-05) a one-off change deleted the `imobiliare` and `hitchmosher` sources and their listings, whose price history went with them; the feed's rows (`imobiliare-feed`) stayed. Also `starred_at` (2026-12-02), when the owner starred it; the import never touches it, and a starred listing stays visible under the Starred filter after it is gone.
- **price_history** — append-only. Since 2026-12-02 one row per price change: a new listing, or a price that differs from the listing's latest row (it was one row per Refresh). Primary key is (listing, observed_at), so a second row in the same millisecond is a no-op.

A database made before brief 45 (2026-12-05) also holds a **saved** table, the Saved tab's apartments: nothing reads it,
nothing deletes it, and `schema.sql` no longer creates it, so a new database has none. Deleting it is a later call, once
the owner has a dump (brief 45's owner step).

`listings` has `price_plus_vat` (2026-10-27): 1 when the page gave the price before VAT ("+ TVA"), and the table then shows "+TVA" beside the price and the €/m². It is NULL on rows from before the column. Columns added after the first release are listed in `db/migrate.ts`, which adds each one to an existing database at boot when it is missing.

Listings whose `last_seen` is older than the most recent refresh of their source are "stale" — likely delisted. UI dims them rather than deleting; the user might want to see the last known price. Since 2026-10-27 the table works this out from `/api/sources` on every load (`staleCutoffs` in `ListingsTable.tsx`): the source's `last_run_at` when its last run succeeded and found at least one listing, else the newest `last_seen` among its listings, minus 5 seconds. A failed run changes neither, so it dims nothing, and since 2026-11-04 neither does a run that found no listings: a site that changed its markup makes its adapter return an empty list, and every one of its listings looked delisted. `npm run refresh` marks such a source EMPTY; the Source select says "found no listings" beside its last run. The Age cell's title gives the last-seen time.

## Adapter strategy split

Two strategies live in `scraper/src/adapters/`:

- **cheerio path** — a plain HTTP session with a browser UA + cookie persistence (`lib/fetch.ts`), then parse with cheerio. Used by 6 of the 7 search adapters. The session follows redirects by hand and checks every hop.
- **Feed path** — `imobiliare-feed` reads imobiliare.ro's RSS feed with one plain `fetch` that names the app, parsed by cheerio in XML mode; title and link only.
- **Playwright path** — shared chromium launcher (`lib/playwright.ts`), navigate, wait for the listing grid, dump `page.content()` into cheerio. Used by storia.ro only. Every request the page makes, and every redirect hop, is refused if it goes to a local address.

Both end up passing rendered HTML to cheerio, so listing-parsing code looks similar across the two paths. The only structural difference is *how the HTML got here*.

## Why no dedup, no scheduler

Each of these is a category of complexity the user explicitly opted out of in scoping. Revisit only if a clear pain point appears in actual use. See `decisions.md` for the reasoning at the time. Auth was on that list too until 2026-11-04, when the app was readied for the VPS (decisions.md, "On the VPS at /ro-housing, behind sign-in").

## What lives where

- `api/src/server.ts` — the process: loads `.env` (`loadEnvFile()` in `config.ts`), imports the app after it, reads the settings, builds the app, listens, and closes the app with `close-with-grace`. In development tsx runs it as TypeScript; `npm run build` compiles `src/` to `api/dist/` with `tsc -p tsconfig.build.json` (tests, `testing/` and fixtures left out, `db/schema.sql` copied), and the container runs `node dist/server.js`. Only this file listens.
- `api/src/config.ts` — the one reader of the environment: `loadConfig()` names every bad variable, and `databasePath()`, `loadSeedConfig()` and `loadEnvFile()` sit beside it.
- `api/src/app.ts` — `buildApp(config, { server })`: the zod compilers, the plugins in order (errors, Host, Origin, sign-in), then the features. It never listens.
- `api/src/plugins/` — what every route inherits, each in `fastify-plugin`: `errors.ts` (the one error handler, `{ error: string }`), `host-guard.ts` (DNS rebinding) and `origin-guard.ts` (other websites; there is no CORS), `auth.ts` (the vendored ward-auth plugin) and `accounts.ts` (the accounts on the app's database, which `seed.ts` also uses).
- `api/src/seed.ts` — the script that makes a local account.
- `api/src/features/<name>/` — one folder per part of the API, used through its `index.ts`: `health`, `sources` (`GET` only), `listings`, `import` (the token-guarded way in, with `clean.ts` for the per-listing checks). Each holds `routes.ts` (thin handlers with their zod schemas), `schema.ts` (the request and response schemas), `store.ts` (the SQL) and the tests.
- `api/vendor/ward/`, `web/vendor/ward/` — the vendored ward-auth library (a generated copy; upgrade it with the wzd_auth repo's vendoring script, never by hand).
- `api/src/db/` — schema, connection (opened when the module loads), `migrate.ts` (columns added after the first release). No ORM.
- `api/src/lib/` — helpers that import no Fastify: `api-prefix.ts`, `error-body.ts`, `fold.ts` (the search's accent folding).
- `scraper/` — its own npm package (cheerio, Playwright, zod, tsx), never in the image. `npm ci --prefix scraper` downloads Chromium for it.
- `scraper/src/adapters/` — one file per site, all exporting the same `Adapter` interface from `types.ts`. New site = new file + register in `index.ts`, then a line in `scrape/sources.json`.
- `scraper/src/scrape/` — `npm run refresh`: `refresh.ts` (the entry: arguments, Ctrl+C, closing the browser), `run.ts` (the loop, `--source`, `--dry-run`, `--from`, the summary and the exit code), `post.ts` (the import request), `sources.json` (the search URLs) and `fixtures/sample-run.jsonl` (a made-up `--dry-run` file). It never opens a database. Its test runs against the API's real import route, imported from `api/src/` (so it needs `api/`'s packages installed).
- `scraper/src/config.ts` — the scraper's one reader of the environment: `loadRefreshConfig()` and `invocationDir()`.
- `scraper/src/lib/` — `fetch.ts` (cookie-aware HTTP over `node:http`/`node:https`: redirects followed by hand, every hop checked, a lookup that connects only to public addresses), `url.ts` (normalize, site name, local-address guard), `playwright.ts` (browser singleton, and the filter that keeps Chromium off local addresses), `normalize.ts` (Romanian price/rooms/m² parsers).
- `api/src/testing/test-app.ts` — a bare Fastify with the compilers and the error handler, for testing a feature alone.
- `web/src/pages/` — `ListingsPage`, the one screen: the search, the head band and the table.
- `web/src/lib/` — `format.ts` (price, m² and €/m² formatting), `search.ts` (the search and its address), `refreshPrompt.ts`, `useLayout.ts` (table or cards), `cn.ts`.
- `web/src/components/` — `ListingsTable`, `PriceHistory` (inline-SVG sparkline), `RefreshPrompt`, `ApiErrorNotice` (the alert with Retry that a page shows in place of its list when the API fails, worded by `apiErrorMessage` in `api.ts`), `AccountButton` (the user's name in the header and the account dialog).
- `web/src/` sign-in — `base.ts` (`API_BASE`, the app's base path), `auth.ts` (sets up the vendored hooks; a 401 asks again), `route.ts` (the three addresses), `AuthGate.tsx`, `LoginPage.tsx`, `messages.ts` (the hooks' error codes in words).
