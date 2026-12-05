# Brief 45: The Saved tab, Fetch details and Fill the gaps are gone

**Depends on:** 43 and 44.
**Builder:** Opus (the largest removal: a feature with a model call, its tests, fixtures and docs).
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Filed 2026-12-02 from the owner's answer on the Saved tab; design record:
[wiki/rethink-2026-12.md](../../wiki/rethink-2026-12.md), "Drop".

## Context

The owner, 2026-12-02: "Can you rethink ro-housing to make it more easy-to-use and drop unneded features." Asked whether
the Saved tab goes, the owner answered the same day: "Star instead (Recommended)": drop it after dumping the `saved`
table, with a star on each listing as the shortlist (brief 44), and let Chromium leave the server image (brief 46).

What goes:

- web: [SavedPage.tsx](../../../web/src/pages/SavedPage.tsx) (513 lines), `components/SavedTable.tsx`,
  `ApartmentForm.tsx`, `FillGaps.tsx`, `lib/apartment.ts` and their tests; the Saved tab and panel in
  [App.tsx](../../../web/src/App.tsx); the saved and fill calls and types in [api.ts](../../../web/src/api.ts).
- api: `features/saved/` whole (routes, fill routes, store, schema, `details/` with `extract.ts`, `fetchPage.ts`,
  `pageText.ts`, `fill.ts` and `fixtures/`), `lib/wicket.ts` and its test, `wicket` in
  [config.ts](../../../api/src/config.ts), the Wicket client in [server.ts](../../../api/src/server.ts), the `wicket`
  option of `buildApp`.
- With one screen left, the tab bar goes, and with it the phone's bottom bar.

## Decisions

All settled. None of them is open.

- **Code goes, data stays.** `CREATE TABLE saved` leaves `schema.sql`, so a new database has no such table; an existing
  one keeps the table and its rows, unread. The `saved` entry of `ADDED_COLUMNS` goes (it would fail on a database
  without the table). Deleting the table is a later call, after the owner has the dump.
- `lib/fetch.ts`, `lib/url.ts`, `lib/normalize.ts` and `lib/playwright.ts` stay for now: the adapters use them, and
  brief 46 moves them. `lib/fold.ts` (brief 40) stays: the search uses it.
- `App.tsx` renders the header, the one search island and the footer. The Tabs wrapper in `components/ui/` goes if
  nothing else uses it.
- docs/decisions.md, under "The 2026-12-02 rethink": Saved and Fill the gaps dropped; "A model only on request, through
  Wicket", "The page is a draft", "One generic extractor", "Store the photo's link" and "Phone navigation is a bottom
  bar" stay as history, marked retired.
- **Unslop, folded or gone** ([todos/unslop-the-ui.md](../../todos/unslop-the-ui.md)): the Saved rows (`floorsTotal`,
  `Clear`), the two FillGaps rows and the two `not found` rows go with the code. The sign-in line
  `Sign in to see the listings and your shortlist.` becomes `Sign in to see the listings.`
  ([LoginPage.tsx](../../../web/src/LoginPage.tsx), line 53).

## Files you OWN

- Everything listed under Context, `web/src/LoginPage.tsx` (the one line), `web/src/components/ui/Tabs.tsx` and its
  test (if unused), `api/src/db/schema.sql`, `api/src/db/migrate.ts` and its test
- e2e: the Saved screens in `e2e/fixtures.ts`, `e2e/shots.spec.ts` and `e2e/floor.spec.ts`
- `docs/architecture.md`, `docs/overview.md`, `docs/decisions.md`, `docs/adapters.md` ("Single listing pages" goes),
  `docs/design.md`, `docs/testing.md`, `README.md`, `docs/images/saved.webp`, `draft-phone.webp` and
  `blocked-phone.webp` (deleted), `docs/images/shots.md`, `docs/images/demo-seed.mjs`, the root `CLAUDE.md` (its first
  line names the Saved shortlist)
- `corpus/todos/unslop-the-ui.md`, `corpus/wiki/status.md`, `corpus/log.md`, `corpus/verify/2026-12-02-one-screen/`
  (new, the shots)

## Files you must NOT touch

- The listings, import and sources features beyond the lines named, `api/src/scrape/`, the adapters, other repos.

## Steps

1. Before shots of the app at 1280x800 light and 390x844 dark into `corpus/verify/2026-12-02-one-screen/`.
2. Remove the web side; `App.tsx` becomes one screen.
3. Remove the API side; `schema.sql` and `migrate.ts` as decided, with a migrate test on a database that has the
   `saved` table (kept, rows intact) and one that hasn't (boots).
4. e2e, the docs, the README images, the root `CLAUDE.md`, the unslop todo.
5. After shots, same sizes and themes.

## Acceptance

- [ ] `npm run check` exits 0 (knip finds nothing left over).
- [ ] `/api/saved` answers 404 on the dev API; an existing database still holds its `saved` rows after a boot.
- [ ] The dev app is one screen with no tab bar on desktop or phone.
- [ ] Before and after shots exist.
- [ ] `bash corpus/lint.sh` passes.

## Owner steps

1. Dump the saved flats, before or after the deploy (the table stays in the database either way). On the box, as the
   services account, with the app opened first (the API sleeps):
   `export DOCKER_HOST=unix:///run/user/$(id -u)/docker.sock`, `cd /srv/ro-housing-api`, then
   `docker compose -f infrastructure/docker-compose.yml exec -T ro-housing-api node -e "const D=require('better-sqlite3');const d=new D('/data/ro-housing.db',{readonly:true});process.stdout.write(JSON.stringify(d.prepare('SELECT * FROM saved').all(),null,2))" > saved-2026-12.json`.
   Copy the file somewhere you keep.
2. `node cli.ts ro-housing all` from vps-deploy.
3. Then vps-deploy brief 54 takes `WICKET_URL` and `WICKET_TOKEN` off the stack, and wicket brief 24 drops ro-housing
   from its docs.

## Owner decisions

- Answered 2026-12-02 (owner): "Star instead (Recommended)": drop the Saved tab and Fill the gaps after dumping the
  `saved` table. Keeping the table unread, and the rulings retired, are the controller's calls.
- Asked 2026-12-05 (owner): "Do a local setup for wicket and update the code accordingly to work. Simulate an remote
  environment with docker containers and then you can write the code". The brief was built and checked on a Docker
  copy of the box, its owner step 1 included.

## Outcome (2026-12-05)

Built as briefed. The web app is the header, the Listings island and the footer: `SavedPage`, `SavedTable`,
`ApartmentForm`, `FillGaps`, `lib/apartment.ts`, the `Tabs` wrapper and the saved and fill calls in `api.ts` are gone,
and with them the bottom bar. The API lost `features/saved/` whole (the routes, the fill routes, the store, the schema
and `details/` with its fixtures), `lib/wicket.ts`, `wicket` in `config.ts`, the client in `server.ts` and the option of
`buildApp`. `schema.sql` no longer creates `saved` and `migrate.ts` no longer adds its column; a database that has the
table keeps it and its rows. The sign-in line reads `Sign in to see the listings.`

Beyond the list, each the same removal's leftovers: `ui/Checkbox.tsx` and its test (its last users were the Saved form
and brief 43's Sources page); `FieldError`, `floorLabel()` and `fmtFloor()` (only the Saved side used them); the
`bookmark`, `list`, `image`, `pencil` and `trash` icons; `ApiError` no longer exported; `react-hooks/refs` back to an
error in `web/eslint.config.js`, since `SavedPage` was the only file it fired on. `.env.example` and
`docs/owner-setup.md` lost the Wicket settings and the Saved steps, so the owner isn't told to set a token nothing
reads. `normalizeListingUrl()` and `siteOf()` in `lib/url.ts` now have only test callers; brief 46, which moves the
file, can drop them. The e2e "dialogs" spec also lost its Report step, broken since brief 42, and shoots Refresh prompt
instead. The README's hero (from 2026-10-31, still showing Report, Refresh, Sources and Saved) was retaken from the demo
seed, which now stars two listings in place of adding saved flats, and `starred-phone.webp` replaces the three Saved
images.

**Ticket:** none moved; the board was not reachable from this session.
**Commits:** this commit.
**Checks run:**

- `npm run check` exits 0 (knip reports nothing this removal left; its remaining unused exports were there before).
- `migrate.test.ts`: a database with the `saved` table keeps it and its rows over two boots; a new one boots without
  it. `app.test.ts`: every Saved, Fetch details and Fill the gaps route is a 404.
- On the Docker copy of the box: two flats saved through the old `POST /api/saved`, then owner step 1's dump command,
  run as written against the container, wrote both to a JSON file. After the rebuild and a restart on the same data:
  the container starts with the old `WICKET_URL` and `WICKET_TOKEN` still in its env (ignored, no Wicket log line);
  `GET`, `POST /api/saved`, `POST /api/saved/scrape`, `POST /api/saved/fill` and `DELETE /api/saved/1` answer 404;
  both saved rows are still in the table; no `tab` or `tablist` at 1280 or 390, and no sideways scroll at either.
- `npm run test:e2e` against the copy: 10 passed, 10 skipped, 4 failed: the same four layout faults as brief 43, filed
  as [todos/the-listings-overflow-with-long-values.md](../../todos/the-listings-overflow-with-long-values.md). With
  `SHOTS_DIR` set, the 10 screenshot specs pass.
- Before and after shots in [verify/2026-12-02-one-screen/](../../verify/2026-12-02-one-screen/).
- `bash corpus/lint.sh`.

**Checks skipped:** none of the brief's.
**Owner steps:** as listed above: dump the saved flats (step 1), `node cli.ts ro-housing all` (step 2), then vps-deploy
54 and wicket 24 (step 3).
