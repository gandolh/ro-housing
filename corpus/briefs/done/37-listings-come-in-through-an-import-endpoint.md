# Brief 37: Listings come in through a token-guarded import endpoint

**Depends on:** nothing to build. Its deploy waits for vps-deploy brief 53, which makes the token and passes it to the
stack.
**Builder:** Opus (sign-in, schema and data rules).
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Filed 2026-12-02 from the owner's ask to rethink ro-housing. The design record, with the verdict and the order of the
briefs, is [wiki/rethink-2026-12.md](../../wiki/rethink-2026-12.md). This is its first brief and it only adds: the
server's Refresh keeps working.

## Context

The owner, 2026-12-02: "What i want from him is to specify my description or keywords, he will scrap the sources and
present the offers that are available. I can scrape with claude and just insert into the database too, and make it like
a read-only website if this is a better and easier approach."

The verdict is B: the website reads a database that the owner refreshes from their computer (brief 38 adds the
command). This brief is the server's way in.

Today:

- Listings enter only through `POST /api/refresh` ([refresh/routes.ts](../../../api/src/features/refresh/routes.ts)),
  which runs every ticked adapter and calls `upsertListingWithSnapshot()`
  ([listings/store.ts](../../../api/src/features/listings/store.ts)): an upsert on `(source_id, source_uid)` and a
  `price_history` row on every run, whatever the price.
- `markSourceRun()` ([sources/store.ts](../../../api/src/features/sources/store.ts)) writes `last_run_at`,
  `last_run_ok` and `last_run_count`. Source rows are seeded from the adapter registry
  ([db/index.ts](../../../api/src/db/index.ts)), and `listings.source_id` references `sources(id)` with foreign keys on.
- Every `/api` route but `GET /api/health` needs the session cookie: `PUBLIC_ROUTES` and `isPublic` in
  [plugins/auth.ts](../../../api/src/plugins/auth.ts).
- brief-board's server lets its CLI in with a bearer token: `bearerMatches()` in its
  `server/src/plugins/auth/index.ts` hashes both sides with SHA-256 and compares them with `timingSafeEqual`, inside
  ward-auth's `isPublic`. Copy the approach, not the scope: there the token opens all of `/api`.
- Columns added after the first release go in `ADDED_COLUMNS` ([db/migrate.ts](../../../api/src/db/migrate.ts));
  one-off data changes use `PRAGMA user_version`, which is at 1.

## Decisions

All settled. None of them is open.

- **The route.** `POST /api/import`, one source per request, so a failure on a later source keeps the earlier ones.
  Body: `{ source: { id, displayName }, ok, complete, error?, listings: [...] }`. A listing: `sourceUid`, `url`,
  and optional `title`, `priceEur`, `pricePlusVat`, `rooms`, `sqm`, `location`, `text`, `raw`. It answers 200
  `{ returned, inserted, updated, priceChanges, gone, skipped }`.
- **The guard.** `Authorization: Bearer <token>`, checked against `RO_HOUSING_IMPORT_TOKEN` as brief-board does.
  `isPublic` lets `POST /api/import` skip the session only when the bearer matches, and the route checks the bearer
  again, so a signed-in browser without the token gets 401. The token opens this route and nothing else. Without the
  variable the route is not registered and answers 404, as Fill the gaps does without Wicket. A value shorter than
  32 characters fails `loadConfig()` with the variable named. The token is never logged.
- **Validation.** One odd listing never costs the whole source its run, so the checks come in three strengths:
  - *The batch is refused (400)* only when its shape is wrong: the zod schema checks the types, a source id
    `^[a-z0-9-]{1,40}$`, a display name up to 80 characters, at most 2,000 listings, and a `sourceUid` and `url` string
    on each. The route's `bodyLimit` is 5 MB.
  - *The listing is skipped* (counted in `skipped`) when its `url` is not http or https: the table renders it as a
    link, and a `javascript:` URL would run on a click.
  - *The field is stored empty* when a number is out of range, as the extractor's sanity ranges do: `priceEur` outside
    1,000 to 10,000,000, `rooms` outside 1 to 20 or not whole, `sqm` outside 5 to 2,000 (`parseSqm()` reads
    "1.200 mp" as 1.2, so this happens). Text past its length is cut: `title` 300 characters, `location` 200,
    `text` 1,000. `raw` is any JSON object.
- **The source row** is upserted from the body (`id`, `display_name`) in the same transaction, so a site the
  registry doesn't know (an adapter added later on the owner's computer) gets its row. Then the run fields are written
  as `markSourceRun()` writes them.
- **One upsert for both ways in.** The import and today's Refresh call the same store function, so a Refresh also
  follows the rules below while it lasts (brief 43 removes it).
- **Price history.** A row only when the listing is new or its price differs from its latest history row. Sending the
  same body twice adds no row and changes only `last_seen` and the source's `last_run_at`.
- **Gone.** A new column `listings.gone_at`. After a run with `ok`, `complete` and at least one listing, every listing
  of that source missing from the batch gets `gone_at = now` (if it has none); a listing in the batch gets `gone_at`
  cleared. With `ok: false` only the source's run fields change (`last_run_ok = 0`). With `ok` and no listings,
  `last_run_count = 0` and nothing is marked, as "An empty Refresh is a warning, not a success" in
  [docs/decisions.md](../../../docs/decisions.md) says. Nothing is ever deleted.
- **Card text.** A new column `listings.card_text`, from `text`. A one-off backfill under `user_version` 2 fills it
  from `raw_json`'s `snippet` for rows that have one (`json_extract`). Brief 40's search reads it.
- **One transaction per import** (`db.transaction`).
- `GET /api/listings` doesn't change here: gone rows still show until brief 40 hides them.

## Files you OWN

- `api/src/features/import/` (new: `index.ts`, `routes.ts`, `schema.ts`, `routes.test.ts`)
- `api/src/features/listings/store.ts`, `api/src/features/listings/index.ts`, `api/src/features/listings/routes.test.ts`
  (it seeds through the upsert), and a store test beside them
- `api/src/features/sources/store.ts`, `api/src/features/sources/index.ts`
- `api/src/features/refresh/routes.ts` and `routes.test.ts` (only to call the shared upsert; the test mocks it by name)
- `api/src/plugins/auth.ts`, `api/src/config.ts`, `api/src/config.test.ts`, `api/src/app.ts`, `api/src/app.test.ts`
- `api/src/db/schema.sql`, `api/src/db/migrate.ts`, `api/src/db/migrate.test.ts`, `api/src/db/index.ts` (the backfill)
- `docs/architecture.md`, `docs/decisions.md`, `docs/owner-setup.md`, `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- `web/`, `api/src/adapters/`, the saved and issues features, `.env`, other repos. vps-deploy's change is the
  controller's (see Owner steps).

## Steps

1. `config.ts`: `importToken` from `RO_HOUSING_IMPORT_TOKEN` (empty means unset; under 32 characters is a config
   error naming the variable). Tests for unset, empty, short and good.
2. `schema.sql` and `ADDED_COLUMNS`: `listings.gone_at INTEGER`, `listings.card_text TEXT`. The backfill under
   `user_version` 2 in `db/index.ts`. A migrate test on a database of the old shape.
3. The store: one upsert that keeps `first_seen`, sets `last_seen`, `card_text` and the fields, clears `gone_at`,
   and adds a history row by the rule above; a function that marks a source's missing listings gone; `upsertSource()`
   beside `markSourceRun()`. `refresh/routes.ts` calls the same upsert.
4. `plugins/auth.ts`: the bearer check, and `isPublic` true for `POST /api/import` with a matching bearer.
5. `features/import/`: the route, registered by `buildApp` only when the token is set, with its zod schemas and a
   401 `{ error }` for a missing or wrong bearer.
6. Route tests on `buildApp` with a `:memory:` database: no token set gives 404; a wrong bearer gives 401; a session
   cookie alone gives 401; a good import answers its counts; the same body again gives `inserted 0, priceChanges 0`
   and no new history row; a changed price gives one history row; a complete run marks the missing listing gone; an
   incomplete run marks none; an empty run marks none and writes `last_run_count 0`; `ok: false` changes only the
   source's fields; an unknown source id gets its row; a `javascript:` URL is skipped and counted while the rest
   imports; `rooms: 2.5` and `sqm: 1.2` are stored empty; a batch with no `source` gives 400; a gone listing seen again
   is cleared.
7. `docs/decisions.md`: a heading "The 2026-12-02 rethink" that links the corpus page and records "Listings come in
   through an import", naming the rulings it changes: price history becomes one point per price change (it was one per
   Refresh, "On-demand only, no background scheduler"); refreshing stays on the owner's word, and moves to the owner's
   computer when brief 43 removes the server's Refresh ("On the VPS at /ro-housing, behind sign-in", "Refresh stays
   button-only"). `docs/architecture.md`: the import flow and the two new columns. `docs/owner-setup.md`, "What the
   vps-deploy stack needs": `RO_HOUSING_IMPORT_TOKEN`.
8. `corpus/wiki/status.md` and `corpus/log.md`.

## Acceptance

- [ ] `npm run check` exits 0.
- [ ] The route tests in step 6 pass.
- [ ] On the dev API started with a scratch database and a test token (`RO_HOUSING_DB=<scratch file>`,
      `RO_HOUSING_IMPORT_TOKEN=<a 32-character test value>`), `curl` posting a two-listing body answers
      `inserted 2`, and the same `curl` again answers `inserted 0, priceChanges 0`. Without the bearer it answers 401.
- [ ] `bash corpus/lint.sh` passes.

## Owner steps

1. vps-deploy brief 53 generates `RO_HOUSING_IMPORT_TOKEN` in its setup script and passes it in the ro-housing stack's
   environment. Until it is built, the route stays absent and nothing else changes.
2. Then, from vps-deploy: `npm run setup -- --stack ro-housing`, then `node cli.ts ro-housing server`.
3. Check: `curl -s -o /dev/null -w '%{http_code}\n' -X POST https://<your domain>/ro-housing-api/api/import` prints
   `401` (the route is there and wants the token).

## Owner decisions

- Asked 2026-12-02 (owner): "I can scrape with claude and just insert into the database too, and make it like a
  read-only website if this is a better and easier approach." The verdict (B), the token's name, the route, and the gone
  and price rules are the controller's calls; the reasons are in the design record.

## Outcome

Built 2026-12-02 (4c60508 to 296ca5d), Ready for deploy. It waits on vps-deploy brief 53's setup, which writes the
token; until then the route is absent and nothing else changes.

- **The route** (`api/src/features/import/`): `routes.ts`, `schema.ts`, and two files beside them, `store.ts` (the
  one `db.transaction`) and `clean.ts` (the per-listing skip, range and cut rules). `buildApp` registers it only with
  `RO_HOUSING_IMPORT_TOKEN` set. `plugins/auth.ts` exports `tokenDigest()` and `bearerMatches()` and lets
  `POST /api/import` past the session only on a matching bearer; the route checks again in its own `onRequest`, before
  the body is read. Every 401 is `{ error: "unauthorized" }`.
- **Beyond the brief's letter.** A listing with an empty `sourceUid` is skipped like a bad URL. Optional fields also
  take `null`, and `displayName` needs at least one character. Text is trimmed before it is cut, and a price is rounded
  to whole euros. Gone marks need at least one listing stored after the skips, not just one sent, so a batch whose every
  URL is bad marks nothing. `last_run_count` is the number stored. The server's Refresh passes each card's
  `raw.snippet` as its text, or every Refresh would empty the backfilled card text.
- **Without the token** a signed-in session gets 404; a request with no session gets the session check's 401 either
  way. So the brief's owner check (a bare POST printing 401) can't tell whether the route is there; the end move gives
  one that can (the bearer and `-d '{}'` print 400).
- **Tests:** `features/import/routes.test.ts` (20, on `buildApp` with `:memory:`: every case in step 6, plus a non-bearer
  header, the token on other routes, 2,001 listings, a bad source id or name, 413 past 5 MB, a 2 MB batch taken, a
  rollback when one insert fails, and no token in the log), `features/listings/store.test.ts` (7),
  `db/migrate.test.ts` (3 more: both columns on an old database, the backfill, a second run a no-op),
  `config.test.ts` (unset, empty, short, good).
- **Checks:** `npm run check` exit 0 at 296ca5d. The acceptance curls on the dev API (scratch database, a made-up
  32-character token): inserted 2, then inserted 0 and priceChanges 0, 401 without the bearer or with a wrong one, 401
  for the token on `GET /api/listings`, and the token absent from the log. One extra commit (23bba9e) fixed the test's
  types, which vitest had run green.
- **For brief 38:** the shared upsert is `upsertListing()` (was `upsertListingWithSnapshot()`); `.env.example` doesn't
  name `RO_HOUSING_IMPORT_TOKEN` yet.
