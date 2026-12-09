# Testing

The three packages use **Vitest 4**. Jest is intentionally absent — don't add it back.

```sh
cd api && npm test              # one-shot, exits when done
cd api && npm run test:watch    # watch mode

cd scraper && npm test

cd web && npm test
cd web && npm run test:watch
```

Each `test` script runs `vitest run` (single-shot, suitable for CI). `test:watch` is `vitest` (interactive).

## api/

- Runtime: `environment: 'node'`. No DOM.
- Config: [api/vitest.config.ts](../api/vitest.config.ts).
- Globs: `src/**/*.test.ts`.

**What's covered today**

| File | What it exercises |
|------|-------------------|
| `src/app.test.ts` | The real app on an in-memory database (`RO_HOUSING_DB=:memory:`), with `inject()`: the `/ro-housing-api` prefix stripped, the health check open, every other `/api` route 401 without a session, no sign-up and no rename (404 for a signed-in session), a seeded account signing in from `PUBLIC_ORIGIN` with a `ro_housing_session` cookie on `/ro-housing-api` that reads and writes, the Host and Origin guards still in front, a wrong password refused, every route of the Saved tab, Fetch details and Fill the gaps a 404. |
| `src/config.test.ts` | `loadConfig`: the local defaults, the container's settings, every bad variable named at once, half the Ward settings or a callback outside `/ro-housing-api` refused, the Wicket settings a stack may still pass ignored. |
| `src/plugins/host-guard.test.ts` | The guard against DNS rebinding: the allowed hostnames, `HOST` and `PUBLIC_ORIGIN`'s host, reading the hostname out of `Host` (port dropped, IPv6 in brackets, malformed values refused), and a bare Fastify instance driven with `inject()` answering 403 to `Host: evil.example:3000` on a read and a post and to a blank `Host`, and serving `localhost`, `127.0.0.1` and `[::1]` on any port and the `HOST` address when set. One test listens on a throwaway port and sends an HTTP/1.0 request with no `Host` over a raw socket, since `inject()` always fills one in. |
| `src/plugins/origin-guard.test.ts` | The guard that refuses other websites: the allowed-origin list, `WEB_ORIGINS` and `PUBLIC_ORIGIN`, and a bare Fastify instance driven with `inject()` (no port, no database) answering 403 to `Origin: https://evil.example` on a read, a form post and a preflight, and serving requests with no Origin or the app's own. |
| `src/db/migrate.test.ts` | `addMissingColumns` on in-memory databases: an old-shape one (today's `schema.sql` without the added columns) gains `price_plus_vat` (and `sources` gains `last_run_count`) and keeps its rows; a second run and a new database are no-ops. The `saved` table, no longer in `schema.sql` (brief 45): a database that has it keeps it and its rows over two boots, and a new one boots without it. `dropRetiredSources` (brief 43's `user_version` 3) on a database holding rows of imobiliare, hitchmosher, the feed and storia: the first two and their listings and price history go, the others stay, and a second run deletes nothing. Never opens `data/`. |
| `src/features/sources/routes.test.ts`, `listings/routes.test.ts`, `health/routes.test.ts` | The same for the other routes: reply keys, sort and order, no `PUT` on a source, a stray column dropped, a bad stored value answering the fixed 500. |
| `src/plugins/errors.test.ts` | The error handler: a thrown message never in the reply, Fastify's own 4xx kept with its status in `{ error }`, a schema failure answering 400 with the first issue's message, a reply that breaks its schema answering the fixed 500. |
| `src/config.test.ts` (also) | `databasePath()`, `loadSeedConfig()`, and `loadEnvFile()` finding the repo root from where the module sits. |
| `src/db/defaults.test.ts` | A fresh database has no source rows (an import makes each one; nothing has seeded them since brief 46) and is at `user_version` 3. The route and store tests insert the source rows they use. |

**Reply keys.** The web's types in `web/src/api.ts` are hand-written, so a response schema and its web type can drift. Each route test lists the keys the web has always been sent, in order (`Object.keys(reply)`), taken from the replies the API sent before the server moved to schemas, so a field added to a schema, dropped from it, or reordered fails a test.

**Conventions**

- Co-locate tests next to the file under test (`foo.ts` → `foo.test.ts`).
- `globals: false` — always `import { describe, expect, it } from 'vitest'`.
- Test a feature alone with `testApp()` (`src/testing/test-app.ts`: a bare Fastify with the zod compilers and the error handler) and `inject()`, never a listening server. Each route has a test for its success (with the reply's keys) and for input that fails its schema.
- When you find a bug, write a failing test first. If you can't fix the bug yet, mark the test `it.fails(...)` so the suite stays green and the test will flip to passing once the bug is gone.

## scraper/

- Runtime: `environment: 'node'`, as `api/`. Config: [scraper/vitest.config.ts](../scraper/vitest.config.ts). Globs: `src/**/*.test.ts`.
- `src/scrape/run.test.ts` imports the API's `buildApp`, `loadConfig` and database from `api/src/` and runs `npm run refresh` against the real import route on an in-memory database, so the two sides can't drift. It needs `api/`'s packages installed too.

**What's covered today**

| File | What it exercises |
|------|-------------------|
| `src/scrape/run.test.ts` | `npm run refresh` with a fake registry against the API's real import route: one request per source, a scrape that throws posted as `ok: false`, the summary lines and the exit codes (0, 1, 2, 3 and Ctrl+C), a second run reporting 0 new and a changed price, `--dry-run` posting nothing, `--from` scraping nothing, the sample run imported then 0 new, a 400 printed as REFUSED, a refused token or an unreachable server stopping the run; `sources.json` naming registered adapters; paging (complete when a page adds nothing new, the page cap, the RSS feed whole). |
| `src/config.test.ts` | `loadRefreshConfig`: the environment over the settings file over the default, one key at a time; the file under `HOME`, never the repo's `.env`; `process.env` left alone; a bad address or a short token named without echoing the token; an unreadable file. `invocationDir()`. |
| `src/lib/normalize.test.ts` | All the `normalize.ts` helpers — `parsePriceEur`, `extractPriceEur` (the adapters' price: the numbers in front, ranges, discounts, €/m², "Preț vechi", the 5,000-5,000,000 € range), `extractPrice`/`cardPrice`/`isPlusVat` (the "+ TVA" mark, on the amount it follows), `parseRooms`, `parseSqm`, `cleanText`, `slugFromUrl`. Includes regression tests for the imobiliare data-quality bugs (discount-fragment price, fractional rooms); the title-price and neighborhood helpers went with imobiliare's search adapter (brief 43). |
| `src/adapters/imobiliare-feed.test.ts` | The RSS feed reader on a made-up feed: keeps flats for sale in Timișoara with title and link only, drops rentals, houses, land, other towns, repeats and other hosts; refuses any URL but the feed without a request; one request naming the app; a 403 or a non-RSS answer fails the run. |
| `src/lib/playwright.test.ts` | The shared Chromium, with `playwright` mocked: a launch that fails once is retried on the next call, calls share one browser, a disconnected browser is replaced (and a late event from an old one does not drop the new one), and `closeBrowser()` survives a failed launch; `--disable-dev-shm-usage` only when `launchArgs(true)`. The local-address filter: what it lets through, one lookup per host; with a fake context, the route handler aborting a local first request and any popup's, the DevTools session failing a redirect hop to a local address; a refused navigation reported as a local address, service workers blocked. |
| `src/lib/fetch.test.ts` | The HTTP session against a server on loopback, reached only through a test-only `connectTo` that runs after the check: a public answer fetched with the browser headers; the vetting lookup asked on the https path too; a name that answers public to the check and `127.0.0.1` to the connection (rebinding) refused with the server never asked; redirects to a loopback IP or a private name refused after the first request only; cookies set by a redirect sent with the next hop; at most 5 redirects; another scheme refused; `HTTP 404 for <url>`; gzip, deflate (both forms) and br decoded; a gzip bomb stopped at 20 MB. The vetting lookup in both call shapes (one address, `all: true`). |
| `src/lib/url.test.ts` | URL normalization (tracking params, hash, trailing slash), site names, the local-address guard, IPv6 forms that carry an IPv4 address (mapped, NAT64, IPv4-compatible) and 6to4. |

## web/

- Runtime: `environment: 'happy-dom'`. Lighter than jsdom; fast enough.
- Config: [web/vitest.config.ts](../web/vitest.config.ts).
- Setup: [web/src/test/setup.ts](../web/src/test/setup.ts) — wires up `@testing-library/jest-dom` matchers and runs RTL `cleanup()` between tests (needed because we don't use `globals: true`).
- Globs: `src/**/*.test.ts` and `src/**/*.test.tsx`.

**What's covered today**

| File | What it exercises |
|------|-------------------|
| `src/lib/cn.test.ts` | The `cn()` helper — class joining, conditional objects, tailwind-merge conflict resolution. |
| `src/components/ui/Button.test.tsx` | Render, variant classes, click handler, disabled-state click suppression. |
| `src/components/ui/Dialog.test.tsx` | Trigger-open, title/description rendering, close-button unmount (with `waitFor` because Base UI has a 150ms fade-out transition). |
| `src/lib/format.test.ts` | €/m², rounded to whole euro. |
| `src/pages/ListingsPage.test.tsx` | Staleness with `fetch` stubbed: on a fresh load, rows older than their source's last good run carry `data-stale` (also for a source whose last run failed), the Age cell's title has the last-seen time; a source that failed on its last run is named in the head band, and one that never ran is in neither the band nor the Source select, with no Refresh button; a listing priced before VAT shows +TVA beside its price and €/m²; with the API down (a 502 from the proxy), the alert and Retry instead of "No listings yet". |
| `src/components/ListingsTable.test.tsx` | The Source badge shows the source's display name from the sources list with the id in its title, and falls back to the id when the list has no row for it. |
| `src/AuthGate.test.tsx` | Sign-in with the vendored hooks on a stubbed `/ro-housing-api/auth`: signed out shows the login page at `/login` with no sign-up and no Ward button (one when the API has Ward), a wrong password is said and the right one shows the app; a 401 from `api.ts` tells its listeners; `pageOf` reads the three addresses. The page tests' `fetch` stubs refuse any call without the `/ro-housing-api` prefix. |
| `src/App.test.tsx` | One screen: the Listings search with no tabs, no tab list and no Refresh button, and no call to `/api/saved`. |

**Conventions**

- Co-locate tests next to the file under test.
- Use React Testing Library: query by role, never by class name or DOM structure.
- Use `userEvent` (not `fireEvent`) for interactions — it simulates the full event chain so Base UI state machines behave correctly.
- When Base UI components do enter/exit animations, wrap the post-action assertion in `waitFor(...)` instead of using fake timers.

## Bugs as tests

Whenever a bug is found in the live app, the fix lands together with a regression test that would have caught it. The current `normalize.test.ts` has explicit tests for the four imobiliare adapter bugs found in the session 3 Playwright audit:

- the card's price comes out of "+ 2000 € Discount … 111.359 €" (`pickLargestPriceEur` then; `extractPriceEur` since 2026-10-27, which also skips the "Preț vechi" amount)
- `parseRooms` rejects the wrong half of "1,5 camere"
- `stripTrailingPrice` removes the embedded euro suffix from titles
- `locationFromImobiliareUrl` extracts the neighborhood from the URL slug

If any of these tests goes red, the corresponding adapter behavior regressed.

## Browser checks (Playwright, the root harness)

`npm run test:e2e` runs `e2e/` with `@playwright/test` 1.63.0 (headless Chromium, two workers at most). It is not part of `npm run check`: it needs a running app. The specs:

- `e2e/floor.spec.ts`: the Floor on Listings, the one screen, in both themes: a focus ring of 2 px or more on every control the keyboard reaches, no running transition under `prefers-reduced-motion`, no sideways scroll at 390 and 360 px, and the Light, Dark and System switch with the island's shadow following it.
- `e2e/shots.spec.ts`: the first-screen row counts, the 8 px gap between neighbouring cells, and, with `SHOTS_DIR=<folder>`, screenshots of Listings, the sign-in page, the account and Refresh prompt dialogs, and the empty and error states (kept out of git).

Start the API on a scratch database (`RO_HOUSING_DB` in a throwaway folder, `npm run seed` for a throwaway account, `docs/images/demo-seed.mjs` for listings: it includes the long values the layout has to hold, a "125.000 €" over "1.838 €/m²", a "+ TVA" price and a row with no rooms, size or price from the longest-named source), then Vite in `web/` over it, and pass `E2E_BASE_URL`, `E2E_USERNAME` and `E2E_PASSWORD`. Nothing the app does reaches a listing site or Wicket since brief 45, so the specs stub nothing. The clock is frozen so ages and the `new` mark are stable.
