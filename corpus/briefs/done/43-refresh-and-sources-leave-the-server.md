# Brief 43: The Refresh button, its route and the Sources tab are gone

**Depends on:** 37, 38, 40 and 41 built and deployed, **and the owner's first live refresh through
`npm run refresh`, logged in [log.md](../../log.md)** under a heading ending
`note | First live refresh through npm run refresh` (brief 38's owner step 3), which this finds:
`grep -n "First live refresh through npm run refresh" corpus/log.md`. Without that heading, don't start: tell the
controller. A rollout ships everything pending at once, and this brief removes the old way, so the new one has
to have worked once first.
**Builder:** Opus (removals across the API, the web app, the data and the docs).
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Filed 2026-12-02 from the owner's ask to rethink ro-housing; design record:
[wiki/rethink-2026-12.md](../../wiki/rethink-2026-12.md), "Drop".

## Context

The owner, 2026-12-02: "Can you rethink ro-housing to make it more easy-to-use and drop unneded features ... make it
like a read-only website if this is a better and easier approach."

Once briefs 37 to 41 are live, listings come from `npm run refresh` on the owner's computer, which reads its URLs from
`api/src/scrape/sources.json`. What is left of the old way:

- **Refresh** in [ListingsPage.tsx](../../../web/src/pages/ListingsPage.tsx): the button, its state, the 409 and
  failure notices, and the per-source result strip (`lastResult`, line 168, a box inside the island); `api.refresh`
  and `RefreshResult` in [api.ts](../../../web/src/api.ts).
- `POST /api/refresh`: `api/src/features/refresh/` and its registration in [app.ts](../../../api/src/app.ts).
- **The Sources tab**: [SourcesPage.tsx](../../../web/src/pages/SourcesPage.tsx) and its test, the tab and panel in
  [App.tsx](../../../web/src/App.tsx) (the `rss` icon tab), `api.updateSource`; `PUT /api/sources/:id`,
  `sourceUpdateSchema`, `sourceParamsSchema`, `sourceSavedSchema` and `updateSource()` in `features/sources/`.
- The failed-source line in ListingsPage counts only sources with `enabled`, a tick box that no longer means anything
  once the Sources tab goes.
- **Two dead adapters**: [imobiliare.ts](../../../api/src/adapters/imobiliare.ts) (search, blocked since 2026-10-16)
  and [hitchmosher.ts](../../../api/src/adapters/hitchmosher.ts) (off, stale URL), with their tests and registry entries.
- e2e: `SCREENS` in [fixtures.ts](../../../e2e/fixtures.ts) names Sources; [shots.spec.ts](../../../e2e/shots.spec.ts)
  shoots `sources-error`.

## Decisions

All settled. None of them is open.

- Everything listed above goes. `GET /api/sources` stays (the source select, the failed line and the Refresh prompt
  read it) and stops returning `searchUrl` and `enabled`.
- The failed line and the source select use the sources that have run at least once (`lastRunAt` set), ignoring the
  old tick boxes.
- The `sources.search_url` and `sources.enabled` columns stay in the table, unread: there is no migration framework,
  and dropping a column buys nothing here.
- A one-off data change (the next `user_version` after brief 37's) deletes the `imobiliare` and `hitchmosher` source
  rows and their listings; their price history goes with them (`ON DELETE CASCADE`). The RSS feed's rows
  (`imobiliare-feed`) stay.
- The tab bar stays, with Listings and Saved, until brief 45 removes Saved.
- **Unslop:** the Sources row (`modified`) and the look row (the result strip's box) of
  [todos/unslop-the-ui.md](../../todos/unslop-the-ui.md) go with what they point at.
- docs/decisions.md, under "The 2026-12-02 rethink": refreshing moved to the owner's computer (the 2026-11-04 "Refresh
  stays button-only" on the VPS no longer holds), the Sources tab was dropped (the approved Sources layout in
  docs/design.md retires), and the two adapters were removed.

## Files you OWN

- `web/src/pages/ListingsPage.tsx` and its test, `web/src/pages/SourcesPage.tsx` and its test (deleted),
  `web/src/App.tsx`, `web/src/App.test.tsx`, `web/src/api.ts`, `web/src/components/Icon.tsx` (an icon left unused)
- `api/src/features/refresh/` (deleted), `api/src/features/sources/` (routes, schema, store, tests), `api/src/app.ts`,
  `api/src/app.test.ts`, `api/src/adapters/imobiliare.ts`, `imobiliare.test.ts`, `hitchmosher.ts` (deleted),
  `api/src/adapters/index.ts`, `api/src/db/index.ts` and a test for the data change, `api/src/lib/normalize.ts` and
  its test (`stripTrailingPrice()` and `locationFromImobiliareUrl()` are used only by `imobiliare.ts`: remove whatever
  knip then reports unused)
- `e2e/fixtures.ts`, `e2e/shots.spec.ts`, `e2e/floor.spec.ts`
- `docs/architecture.md`, `docs/overview.md`, `docs/decisions.md`, `docs/design.md`, `docs/adapters.md`,
  `docs/getting-started.md`, `docs/testing.md`, `README.md`, `docs/images/sources.webp` (deleted),
  `docs/images/shots.md`, `docs/images/demo-seed.mjs`, the root `CLAUDE.md` (its first line counts nine scrapers)
- `corpus/todos/unslop-the-ui.md`, `corpus/wiki/status.md`, `corpus/log.md`,
  `corpus/verify/2026-12-02-no-refresh/` (new, the shots)

## Files you must NOT touch

- The Saved tab and its API, the import route, `api/src/scrape/` (its `sources.json` already leaves the two adapters
  out), other repos.

## Steps

1. Check the gate (the log line). Then before shots of Listings at 1280x800 light and 390x844 dark into
   `corpus/verify/2026-12-02-no-refresh/`.
2. The web app: Refresh, the strip and its notices, the Sources tab and page, `updateSource`; the failed line and the
   source select on sources that have run.
3. The API: the refresh feature, the `PUT` route and its schemas and store function, the two adapters; the data
   change with a test on a database holding rows of both sources and of the feed.
4. e2e: the screens list and the Sources shots.
5. The docs and the README (the Sources screenshot and its shots.md row go), the root `CLAUDE.md`'s description, the
   unslop todo.
6. After shots, same sizes and themes.

## Acceptance

- [ ] `npm run check` exits 0 (knip finds nothing left over).
- [ ] `POST /api/refresh` and `PUT /api/sources/storia` answer 404 on the dev API; `GET /api/sources` has no
      `searchUrl` or `enabled`.
- [ ] The dev app shows two tabs and no Refresh button; Refresh prompt is there; a source that failed on its last run
      is named in the head band whatever its old tick box said.
- [ ] The data-change test passes: the two sources and their listings are gone, the feed's rows stay.
- [ ] Before and after shots exist.
- [ ] `bash corpus/lint.sh` passes.

## Owner steps

- `node cli.ts ro-housing all` from vps-deploy. From then on, refresh with Refresh prompt and Claude Code, or
  `npm run refresh` in your ro-housing checkout.

## Owner decisions

- Asked 2026-12-02 (owner): "drop unneded features" and "make it like a read-only website if this is a better and
  easier approach". Dropping Refresh on the server, the Sources tab and the two adapters follows from the verdict (B),
  the controller's call; the gate is the controller's too.
- Asked 2026-12-05 (owner): "Do a local setup for wicket and update the code accordingly to work. Simulate an remote
  environment with docker containers and then you can write the code". That stands in for the gate: the brief was
  built on a Docker copy of the box instead of after a live `npm run refresh`.

## Outcome (2026-12-05)

Built as briefed, with one change to the gate. No live refresh was logged, so the owner's instruction above replaced
it: a Docker copy of the box (Caddy, the Wicket container with a stand-in cloud, and this app's container built from
`infrastructure/Dockerfile` minus its Chromium layers, which this session's network could not fetch) ran the import
half through Caddy, `npm run refresh --from` a saved run, before anything was removed. A live scrape was not possible
here (the sites do not resolve from the build session), so the first live refresh is now an owner step, logged
honestly in [log.md](../../log.md) rather than under the gate's heading.

The web app lost Refresh, its notices and result strip, the Sources tab and page and `api.updateSource`; the failed
line and the source select read the sources that have run. The API lost `features/refresh/`, the `PUT` route and its
schemas and store function, and the two adapters; `stripTrailingPrice()` and `locationFromImobiliareUrl()` went with
`imobiliare.ts`. `dropRetiredSources()` runs under `user_version` 3 in a transaction.

**Ticket:** none moved; the board was not reachable from this session.
**Commits:** this commit.
**Checks run:**

- `npm run check` exits 0 (knip finds nothing left over); the data-change test holds rows of both sources and the
  feed, and only the feed's stay.
- On the Docker box, before the change: two imobiliare.ro listings imported through `POST /api/import`. After a rebuild
  and a restart on the same data: `user_version` 3, the two listings, their two price-history rows and the
  `imobiliare` and `hitchmosher` source rows gone, the feed's rows kept. Signed in: `POST /api/refresh` and
  `PUT /api/sources/storia` answer 404, `GET /api/sources` returns `id`, `displayName`, `lastRunAt`, `lastRunOk` and
  `lastRunCount`. Listings shows two tabs, no Refresh button, Refresh prompt, and "foxfort.ro failed on its last run".
- Before and after shots in [verify/2026-12-02-no-refresh/](../../verify/2026-12-02-no-refresh/).
- `npm run test:e2e` against the Docker box: 18 passed, 10 skipped, 4 failed. The four are layout faults this brief
  did not touch, shown by the copy's data: the phone card overflows at 360 with a long price and its +TVA, and at 1024
  and 1280 the `imobiliare-feed` badge runs into the Rooms cell on rows with no rooms. Filed as
  [todos/the-listings-overflow-with-long-values.md](../../todos/the-listings-overflow-with-long-values.md).
- `bash corpus/lint.sh`.

**Checks skipped:** a live `npm run refresh` (the gate's own check), for the reason above.
**Owner steps:** `node cli.ts ro-housing all` from vps-deploy (it ships 37 to 44 and this together), then
`npm run refresh` once from the ro-housing checkout: the listings arrive and each source's last run shows.
