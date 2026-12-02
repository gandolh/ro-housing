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
