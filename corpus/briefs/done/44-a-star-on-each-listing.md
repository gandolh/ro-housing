# Brief 44: A star on each listing keeps a shortlist

**Depends on:** 40 (the search filters).
**Builder:** Sonnet (one column, two routes, a toggle and a filter).
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Filed 2026-12-02 from the owner's answer on the Saved tab; design record:
[wiki/rethink-2026-12.md](../../wiki/rethink-2026-12.md). It runs before brief 45, which removes the Saved tab.

## Context

The owner, 2026-12-02: "What i want from him is to specify my description or keywords, he will scrap the sources and
present the offers that are available." Asked whether the Saved tab goes, the owner answered the same day: "Star
instead (Recommended)".

Today each row of [ListingsTable.tsx](../../../web/src/components/ListingsTable.tsx) has Save (`SaveButton`), which
hands the link to the Saved tab, where Fetch details reads the page and the owner confirms a draft. With Saved gone,
its job (keeping a few flats to compare) moves onto the listing, the way storia.ro, imobiliare.ro and OLX keep
favourites. Brief 40 put the filters and the search state in `web/src/lib/search.ts` and the address.

## Decisions

All settled. None of them is open.

- **`listings.starred_at INTEGER`**, added through `ADDED_COLUMNS` in [migrate.ts](../../../api/src/db/migrate.ts) and
  in `schema.sql`. The import never writes it.
- **`PUT /api/listings/:id/star` and `DELETE /api/listings/:id/star`**, behind the session like the other routes,
  204 on success and 404 for an unknown id. With sign-in, the star is the only write the website keeps.
- **Save becomes a star toggle** on each desktop row and phone card: `aria-pressed`, the label "Star <title>", a new
  `star` icon in [Icon.tsx](../../../web/src/components/Icon.tsx), filled when on. The hand-over to the Saved tab
  (`onSaveLink` in [App.tsx](../../../web/src/App.tsx)) goes with it.
- **A "Starred" toggle** among the filters shows only starred listings, gone ones included, with a `gone` mark in place
  of the age. Everywhere else gone listings stay hidden (brief 40). The address keeps it as `starred=1`.
- **No copy from the `saved` table**: it is keyed by URL and holds the owner's own values and notes, and brief 45's
  dump keeps it.

## Files you OWN

- `api/src/db/schema.sql`, `api/src/db/migrate.ts` and its test, `api/src/features/listings/` (routes, schema, store,
  tests)
- `web/src/components/ListingsTable.tsx`, `web/src/components/Icon.tsx`, `web/src/pages/ListingsPage.tsx`,
  `web/src/lib/search.ts`, `web/src/api.ts`, `web/src/App.tsx` (the hand-over only), and their tests
- `docs/architecture.md`, `docs/design.md`, `docs/decisions.md`, `corpus/wiki/status.md`, `corpus/log.md`,
  `corpus/verify/2026-12-02-star/` (new, the shots)

## Files you must NOT touch

- The Saved tab beyond the hand-over (brief 45 removes it), the import, the adapters, other repos.

## Steps

1. Before shots of Listings at 1280x800 light and 390x844 dark into `corpus/verify/2026-12-02-star/`.
2. The column and the two routes. Tests: star, unstar, an unknown id, an import leaves the star alone, a starred gone
   listing shows under `starred=1` and nowhere else.
3. The toggle on rows and cards, the Starred filter, `starred=1` in the address, the hand-over removed.
4. docs/decisions.md under "The 2026-12-02 rethink": the star replaces Save; docs/design.md and docs/architecture.md.
5. After shots, same sizes and themes.

## Acceptance

- [ ] `npm run check` exits 0.
- [ ] The tests in step 2 pass.
- [ ] On the dev app: star two listings, turn Starred on and see the two; reload keeps both.
- [ ] Before and after shots exist.
- [ ] `bash corpus/lint.sh` passes.

## Owner steps

- `node cli.ts ro-housing all` from vps-deploy.

## Owner decisions

- Answered 2026-12-02 (owner): "Star instead (Recommended)": drop the Saved tab and keep a shortlist as a star on each
  listing. The column, the routes and the Starred filter are the controller's calls.

## Outcome (2026-12-02)

Built in 8dbde59. `listings.starred_at` is added in place through `ADDED_COLUMNS` and `schema.sql` (a test builds a database
without it, keeps every row and the `saved` table, and runs the migration twice); the import never writes it, and a test
proves a re-import, a price change and a gone mark leave it alone. `PUT` and `DELETE /api/listings/:id/star` answer 204
(both idempotent) and 404 for an unknown id; the listing answer gains `starred` and `gone`. `GET /api/listings?starred=1`
lists starred rows only, gone ones included, and nothing else shows a gone row. On the web the star toggle (`aria-pressed`,
label "Star <title>", new `star` icon, filled when on) replaces Save on rows and cards, a "Starred" toggle sits among the
filters (`starred=1` in the address and the saved search), a gone listing shows `gone` in place of its age, and
`onSaveLink` is gone from `App.tsx` and `ListingsPage.tsx`. `npm run check` exit 0.

Dev walk (scratch database that started without the column, ports 3198 and 5198, both stopped): starred two listings,
turned Starred on and saw those two, reloaded and both stars and the filter stayed; a starred listing a complete import no
longer saw showed `gone`. Shots in [verify/2026-12-02-star/](../../verify/2026-12-02-star/).

Deviations: the Source and Sort selects are 176 px (were 224 and 208) so the extra filter keeps the head band to one row at
1280 px; on a phone the Starred toggle takes its own row. The Refresh prompt's results address leaves `starred` out.
`SavedPage` still takes `incomingLink` and `onIncomingTaken` (outside this brief's files); `App.tsx` passes `null` and a
no-op until brief 45 removes the tab. `docs/testing.md` was not updated (not in the brief's files).
