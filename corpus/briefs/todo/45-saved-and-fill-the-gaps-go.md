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
