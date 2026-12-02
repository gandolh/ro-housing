# Architecture

## Repo layout

```
ro-housing/
  api/             Fastify backend. /api/sources, /api/listings, /api/refresh, /api/import, /api/saved,
                   /api/health, and sign-in under /auth. vendor/ward/ holds the ward-auth library.
                   src/scrape/ is `npm run refresh`, which runs on the owner's computer and never ships.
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
account one opens a dialog over the app, so an open draft survives); the tabs are not.

Two independent npm packages, each with its own lockfile. No workspaces — `npm install` and `npm run dev` happen separately in each. Intentional: keeps the moving parts minimal for a personal project. The repo root has a `package.json` too, but it only holds the house-style tools and the scripts that run both packages (`npm run check`); it is not a workspace root and nothing is built from it.

## Request flow

The server's Refresh, until brief 43 removes it; [Refreshing from the owner's computer](#refreshing-from-the-owners-computer)
is the way that replaces it.

```
User clicks Refresh in web/
        │
        ▼
POST /api/refresh          (409 if a refresh is already running)
        │
        ▼
For each source where enabled=1 AND search_url IS NOT NULL (sequential, not parallel):
   load adapter from adapters/index.ts registry
   call adapter.scrape(searchUrl) → ScrapedListing[]
   inside try/catch:
     for each scraped row:
       upsertListing(): on conflict bumps last_seen, updates the fields, clears gone_at
       a price_history row only for a new listing or a changed price
   write last_run_at + last_run_ok (+ last_run_count when it worked) on the source
        │
        ▼
Respond with { perSource: [{ id, ok, count, errorMsg?, warning? }] }
   (warning: 'no listings found' when a run worked but returned nothing)
```

Sequential on purpose — running 8 scrapers in parallel would amplify our visible request pattern and tank our chances against anti-bot heuristics. Refresh takes a few seconds longer; nobody cares.

## Refreshing from the owner's computer

`npm run refresh` at the repo root runs `api/src/scrape/refresh.ts` with tsx ([refresh.md](refresh.md) has the
flags, the output and the runbook Claude Code follows).

```
loadRefreshConfig(): RO_HOUSING_URL and RO_HOUSING_IMPORT_TOKEN from the environment,
   else ~/.config/ro-housing/env, else http://127.0.0.1:3000 and no token (never the repo's .env)
        │
        ▼
api/src/scrape/sources.json: [{ id, url }] in run order, each id checked against adapters/index.ts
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
scraping. `api/tsconfig.build.json` leaves `src/scrape` out, so the image never holds the command.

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

## Saving one listing (the Saved tab)

```
User pastes a listing link, clicks Fetch details
        │
        ▼
POST /api/saved/scrape { url }
        │  normalize the URL (drop utm_*, fbclid, the hash, a trailing slash)
        │  already saved? → return it as `existing`, fetch nothing
        │  refuse localhost / private-network hosts (the early 400)
        ▼
fetchListingPage: plain fetch → on 401/403/429/503 or a bot-check page, headless Chromium
        │  every redirect hop checked, the socket connects only to a checked address;
        │  Chromium refuses local addresses too (decisions.md, "Every hop of a fetch is checked")
        │  still a bot check → problem { kind: 'blocked' }, empty draft
        ▼
extractDetails(html, url): five layers, first value per field wins
   1. storia's __NEXT_DATA__ JSON   2. JSON-LD offers (the price only)
   3. label/value lines ("Nr. camere:" + "3")   4. Open Graph (title, image)
   5. phrases in title and prose ("etajul 3 din 3"), a bare price under the <h1>
        │
        ▼
Respond { draft, found, via, problem }   (nothing written to the DB)
        │
User checks each field ("from page" / "edited" / "not on page"), edits, clicks Save
        ▼
POST /api/saved → validate → INSERT into saved (raw_json = what the page said)
```

### Fill the gaps (only when `WICKET_URL` and `WICKET_TOKEN` are set)

```
Fetch details also keeps the page text (features/saved/details/pageText.ts), for about an hour, in memory
        │
User clicks Fill the gaps on a draft with empty fields
        ▼
POST /api/saved/fill { url, missing }        page text gone? → 409 "press Fetch details first"
        │  fillMessages + fillSchema (features/saved/details/fill.ts): the empty fields only, every one nullable
        ▼
Wicket POST /v1/jobs { messages, format }    queue full → 503, shown on the form
        │  → 202 { id, ticket, nowServing, position, status }; ro-housing remembers the id
        ▼
Form polls GET /api/saved/fill/:id           passes Wicket's ?wait=25 long-poll through
        │  queued  → "You're number N, now serving M"     running → "Reading the page…"
        │  failed / cancelled (or Wicket's 404: it forgot) → a one-line notice, form unchanged
        ▼
done → mergeFill: parse the JSON, drop other keys and wrong types, sane() ranges
        │  raw_json of the coming Save gets { ai: { model, values } }
        ▼
Form fills each field still empty right now, marked "from AI" ("edited" once changed)
```

`DELETE /api/saved/fill/:id` cancels (the Cancel button, or leaving the draft while a job runs). Only ids this server started are answered; anything else is a 404. Refresh, Fetch details and the adapters never call Wicket. Without the two settings the routes aren't registered and the draft has no button.

A second Fetch details rebuilds the whole draft, so when the open draft has edits (any field that differs from what the page gave, or notes), the page asks before replacing it; this also covered a "save" handed over from Listings, which the star on Listings replaced on 2026-12-02.

`PUT /api/saved/:id` replaces the whole record (the form always sends every field); `DELETE /api/saved/:id` removes it. Edits never re-fetch the page.

## Data model

Four tables. See `api/src/db/schema.sql` for the canonical version.

- **sources** — one row per adapter we've implemented. Seeded at boot from the adapter registry. Carries the user-pasted `search_url`, an `enabled` flag, and the last-run audit fields: when, whether it worked, and (since 2026-11-04) `last_run_count`, how many listings a run that worked returned.
- **listings** — one row per (source_id, source_uid) pair. `source_uid` is whatever stable identifier we can extract from the source URL (numeric id, slug). `first_seen` and `last_seen` are unix-ms timestamps; `last_seen` only updates on a successful re-scrape. Since 2026-12-02 two more columns: `gone_at`, set when a complete import no longer saw the listing and cleared when it is seen again (nothing is deleted), and `card_text`, the card's text for the search, which the import sends as `text` and Refresh takes from the adapter's snippet; a one-off backfill under `user_version` 2 filled it from `raw_json`'s `snippet`. Also `starred_at` (2026-12-02), when the owner starred it; the import never touches it, and a starred listing stays visible under the Starred filter after it is gone.
- **saved** — apartments the user saved from a link (session 5). One row per normalized URL (`UNIQUE`). The columns hold what the user confirmed; `raw_json` holds what the page said at fetch time (the draft, which layer filled each field, the description) and `fetched_at` when. Never touched by Refresh, never linked to `listings`.
- **price_history** — append-only. Since 2026-12-02 one row per price change: a new listing, or a price that differs from the listing's latest row (it was one row per Refresh). Primary key is (listing, observed_at), so a second row in the same millisecond is a no-op.

`listings` and `saved` both have `price_plus_vat` (2026-10-27): 1 when the page gave the price before VAT ("+ TVA"), and the tables then show "+TVA" beside the price and the €/m². It is NULL on rows from before the column. Columns added after the first release are listed in `db/migrate.ts`, which adds each one to an existing database at boot when it is missing.

Listings whose `last_seen` is older than the most recent refresh of their source are "stale" — likely delisted. UI dims them rather than deleting; the user might want to see the last known price. Since 2026-10-27 the table works this out from `/api/sources` on every load (`staleCutoffs` in `ListingsTable.tsx`): the source's `last_run_at` when its last run succeeded and found at least one listing, else the newest `last_seen` among its listings, minus 5 seconds. A failed Refresh changes neither, so it dims nothing, and since 2026-11-04 neither does a run that found no listings: a site that changed its markup makes its adapter return an empty list, and every one of its listings looked delisted. The Refresh summary marks such a source EMPTY and says so; Sources says "found no listings" beside its last run. The Age cell's title gives the last-seen time.

## Adapter strategy split

Two strategies live in `api/src/adapters/`:

- **cheerio path** — a plain HTTP session with a browser UA + cookie persistence (`lib/fetch.ts`), then parse with cheerio. Used by 8 of the 9 search adapters. The session follows redirects by hand and checks every hop, as for a pasted link.
- **Feed path** — `imobiliare-feed` reads imobiliare.ro's RSS feed with one plain `fetch` that names the app, parsed by cheerio in XML mode; title and link only.
- **Playwright path** — shared chromium launcher (`lib/playwright.ts`), navigate, wait for the listing grid, dump `page.content()` into cheerio. Used by storia.ro only. Every request the page makes, and every redirect hop, is refused if it goes to a local address.

Both end up passing rendered HTML to cheerio, so listing-parsing code looks similar across the two paths. The only structural difference is *how the HTML got here*.

## Why no dedup, no scheduler

Each of these is a category of complexity the user explicitly opted out of in scoping. Revisit only if a clear pain point appears in actual use. See `decisions.md` for the reasoning at the time. Auth was on that list too until 2026-11-04, when the app was readied for the VPS (decisions.md, "On the VPS at /ro-housing, behind sign-in").

## What lives where

- `api/src/server.ts` — the process: loads `.env` (`loadEnvFile()` in `config.ts`), imports the app after it, reads the settings, builds the app, listens, and closes with `close-with-grace` (the app, then the browser). In development tsx runs it as TypeScript; `npm run build` compiles `src/` to `api/dist/` with `tsc -p tsconfig.build.json` (tests, `testing/`, `scrape/` and fixtures left out, `db/schema.sql` copied), and the container runs `node dist/server.js`. Only this file listens.
- `api/src/config.ts` — the one reader of the environment: `loadConfig()` names every bad variable, and `databasePath()`, `loadSeedConfig()` and `loadEnvFile()` sit beside it, with `loadRefreshConfig()` and `invocationDir()` for `npm run refresh`.
- `api/src/app.ts` — `buildApp(config, { wicket, server })`: the zod compilers, the plugins in order (errors, Host, Origin, sign-in), then the features. It never listens.
- `api/src/plugins/` — what every route inherits, each in `fastify-plugin`: `errors.ts` (the one error handler, `{ error: string }`), `host-guard.ts` (DNS rebinding) and `origin-guard.ts` (other websites; there is no CORS), `auth.ts` (the vendored ward-auth plugin) and `accounts.ts` (the accounts on the app's database, which `seed.ts` also uses).
- `api/src/seed.ts` — the script that makes a local account.
- `api/src/features/<name>/` — one folder per part of the API, used through its `index.ts`: `health`, `sources`, `listings`, `refresh`, `import` (the token-guarded way in, with `clean.ts` for the per-listing checks) and `saved` (the Saved tab and Fill the gaps). Each holds `routes.ts` (thin handlers with their zod schemas), `schema.ts` (the request and response schemas), `store.ts` (the SQL or the files) and the tests; `saved/details/` reads one listing page: `fetchPage.ts` (plain HTTP, Chromium fallback, bot-check detection), `extract.ts` (the five layers), `pageText.ts`, `fill.ts`, with `fixtures/` holding trimmed real pages for the tests.
- `api/vendor/ward/`, `web/vendor/ward/` — the vendored ward-auth library (a generated copy; upgrade it with the wzd_auth repo's vendoring script, never by hand).
- `api/src/db/` — schema, connection (opened when the module loads), `migrate.ts` (columns added after the first release). No ORM.
- `api/src/adapters/` — one file per site, all exporting the same `Adapter` interface from `types.ts`. New site = new file + register in `index.ts`, then a line in `scrape/sources.json`. Not a feature: `db/` seeds the sources from its registry, and both the server's `refresh` and `npm run refresh` run it.
- `api/src/scrape/` — `npm run refresh`: `refresh.ts` (the entry: arguments, Ctrl+C, closing the browser), `run.ts` (the loop, `--source`, `--dry-run`, `--from`, the summary and the exit code), `post.ts` (the import request), `sources.json` (the search URLs) and `fixtures/sample-run.jsonl` (a made-up `--dry-run` file). It imports the adapters and `config.ts`, never `db/` or a feature, so a run creates no database.
- `api/src/lib/` — shared infrastructure that imports no Fastify: `fetch.ts` (cookie-aware HTTP over `node:http`/`node:https`: redirects followed by hand, every hop checked, a lookup that connects only to public addresses), `url.ts` (normalize, site name, local-address guard), `playwright.ts` (browser singleton, and the filter that keeps Chromium off local addresses), `normalize.ts` (Romanian price/rooms/m² parsers), `wicket.ts`, `api-prefix.ts`, `error-body.ts`.
- `api/src/testing/test-app.ts` — a bare Fastify with the compilers and the error handler, for testing a feature alone.
- `web/src/pages/` — `ListingsPage` (the unified table), `SavedPage` (add by link, the draft, the saved table, the edit dialog) and `SourcesPage` (per-source URL + enable toggle).
- `web/src/lib/` — `format.ts` (price, m², €/m², floor formatting shared by both tables), `apartment.ts` (form strings ↔ saved record, floor input "P"/"D").
- `web/src/components/` — `ListingsTable`, `PriceHistory` (inline-SVG sparkline), `ApartmentForm` (the draft and edit form), `SavedTable`, `ApiErrorNotice` (the alert with Retry that a page shows in place of its list when the API fails, worded by `apiErrorMessage` in `api.ts`), `AccountButton` (the user's name in the header and the account dialog).
- `web/src/` sign-in — `base.ts` (`API_BASE`, the app's base path), `auth.ts` (sets up the vendored hooks; a 401 asks again), `route.ts` (the three addresses), `AuthGate.tsx`, `LoginPage.tsx`, `messages.ts` (the hooks' error codes in words).
