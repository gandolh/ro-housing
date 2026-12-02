# Brief 40: The Listings tab is a search: words, max price, rooms, source and one sort

**Depends on:** 37 (the `card_text` and `gone_at` columns).
**Builder:** Sonnet (one screen and its query).
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Filed 2026-12-02 from the owner's ask to rethink ro-housing; design record:
[wiki/rethink-2026-12.md](../../wiki/rethink-2026-12.md), "The one flow".

## Context

The owner, 2026-12-02: "Can you rethink ro-housing to make it more easy-to-use and drop unneded features. What i want
from him is to specify my description or keywords, he will scrap the sources and present the offers that are available."

Today [ListingsPage.tsx](../../../web/src/pages/ListingsPage.tsx) puts Refresh, a source select, a sort select
(last seen, first seen, price, m²), an order select, the failed-source line and the count in the island's head band,
over [ListingsTable.tsx](../../../web/src/components/ListingsTable.tsx), which lists every listing and dims a stale one
with a ring. `GET /api/listings` ([listings/routes.ts](../../../api/src/features/listings/routes.ts),
[schema.ts](../../../api/src/features/listings/schema.ts), [store.ts](../../../api/src/features/listings/store.ts))
takes `sort`, `order` and `source`. There is no way to type what you want.

The approved redesign says the opposite on three points
([directions/ro-housing.md](../../../design/estate-redesign/directions/ro-housing.md), line 5): "no rooms or price
filter", "stale rows dimmed in place (never hidden)", and "sort plus order". The owner's ask of 2026-12-02 wins on
all three; step 6 records it.

Accents fold with `fold()` in [extract.ts](../../../api/src/features/saved/details/extract.ts), line 48 (Saved's
reader). [route.ts](../../../web/src/route.ts) `navigate()` writes the bare path, so it drops a query string today.

## Decisions

All settled. None of them is open.

- **The search box.** Label "Search", placeholder „2 camere Girocului”, at the head of the island. Every word must
  appear in the title, the location or the card text (`card_text`, brief 37), with case and accents ignored
  (ș and ş read as s, ț and ţ as t, ă and â as a, î as i). It applies 300 ms after typing stops; Enter applies at once.
  `fold()` moves to `api/src/lib/fold.ts`, and extract.ts imports it from there.
- **Max price.** A number field, "Max price (€)".
- **Rooms.** Four toggles, 1, 2, 3 and 4+, any number on at once, through Base UI's ToggleGroup in a new
  `web/src/components/ui/ToggleGroup.tsx` built by the base-ui skill. Controller's call (owner may overrule): toggles,
  as storia.ro and the other portals show rooms, over a select or a min and max pair.
- **Source.** Today's select, unchanged.
- **One sort** replaces sort and order: Newest first (the default, by first seen), Price, low first, Price, high first,
  and €/m², low first.
- **A filter drops a listing whose value is unknown**: no price under a max price, no rooms under a rooms choice, as
  the portals do. imobiliare.ro's RSS feed has no prices, so it shows when no max price is set or when its source is
  picked. Controller's call (owner may overrule): the other way, unknowns passing, would mix a day of unpriced feed rows
  into every priced search.
- **Gone listings** (`gone_at` set) aren't listed. A listing from a source whose runs aren't complete keeps today's
  ring and dim, computed as now by `staleCutoffs()`.
- **The query** is the server's: `GET /api/listings?q=&maxPrice=&rooms=1,2&source=&sort=newest|priceAsc|priceDesc|ppsqmAsc`.
  SQL keeps `gone_at IS NULL` and the source; the words, the price and the rooms are matched in the store's code (a few
  thousand rows at most), and €/m² sorts there too, unknowns last. `sort` and `order` as they are now go: the web app is
  the only client.
- **The search lives in the address**: `?q=…&maxPrice=…&rooms=2,3&source=…&sort=…`, written with `replaceState`, so
  reload, back and a bookmark keep it. The last search is also kept in `localStorage` under `ro-housing.search` (each
  read and write in try/catch), used when the address has none. Opening and closing the account dialog keeps it.
- **Counts and empties.** The head band says "N listings". With nothing matching, the table area says
  "No listings match." with a "Clear search" button that empties every field.
- **Unchanged:** Refresh and the failed-source line (brief 43 handles them), the table's columns, Save, the `new`
  mark, `+TVA` and the history line. On a phone the search box takes its own row and the filters wrap under it at 48 px,
  as the head band's controls do today.
- **Unslop, folded in** ([todos/unslop-the-ui.md](../../todos/unslop-the-ui.md)): VatMarker's title
  `Before VAT (TVA): the page gives this price without it` becomes `Before VAT (TVA). The page gives this price without it`.

## Files you OWN

- `web/src/pages/ListingsPage.tsx` and its test, `web/src/components/ListingsTable.tsx` (the empty state only),
  `web/src/components/VatMarker.tsx`, `web/src/components/ui/ToggleGroup.tsx` (new) and its test, `web/src/api.ts`
  (`listListings` and its types), `web/src/route.ts` and a test, `web/src/lib/search.ts` (new: the address and storage
  to search state and back) and its test
- `api/src/features/listings/routes.ts`, `schema.ts`, `store.ts` and their tests, `api/src/lib/fold.ts` (new) and its
  test, `api/src/features/saved/details/extract.ts` (the import of `fold` only)
- `e2e/shots.spec.ts` and `e2e/fixtures.ts` where the head band's controls are named
- `docs/design.md`, `docs/decisions.md`, `docs/architecture.md`, `corpus/todos/unslop-the-ui.md`,
  `corpus/wiki/status.md`, `corpus/log.md`, `corpus/verify/2026-12-02-search/` (new, the shots)

## Files you must NOT touch

- The Saved and Sources pages, Refresh, the import, the adapters, the scrape command, other repos.

## Steps

1. Before shots of Listings with the demo seed: 1280x800 light and 390x844 dark, into
   `corpus/verify/2026-12-02-search/`.
2. The API: `fold.ts`, the query schema, the store's filters and sorts, the routes. Tests: every word must match,
   accents and case ignored, a word found only in `card_text`, unknown price and rooms dropped under a filter, gone rows
   left out, each sort, unknowns last on €/m².
3. The ToggleGroup wrapper by the base-ui skill, with a test.
4. `lib/search.ts` and the head band: the box, the two filters, the source, the sort, the count, the empty state;
   the address and storage; `navigate()` keeping the query. Tests for the address round trip and storage that throws.
5. The VatMarker string.
6. docs/decisions.md under "The 2026-12-02 rethink": the search and the three approved rulings it overrides. docs/design.md:
   the head band, the toggles, the hidden gone rows. docs/architecture.md: the new query. Tick the VatMarker row in the
   unslop todo.
7. After shots, same sizes and themes, beside the before shots.

## Acceptance

- [ ] `npm run check` exits 0.
- [ ] The tests in steps 2 to 4 pass.
- [ ] On the dev app with the demo seed: „girocului” finds a listing titled „Girocului”; rooms 2 and 3 with a max price
      leave only matching rows; reload keeps the search; opening and closing the account dialog keeps it.
- [ ] Before and after shots in `corpus/verify/2026-12-02-search/`.
- [ ] `bash corpus/lint.sh` passes.

## Owner steps

- `node cli.ts ro-housing all` from vps-deploy (the API's query and the web app). Then type a few words on the live
  Listings tab.

## Owner decisions

- Asked 2026-12-02 (owner): "specify my description or keywords, he will scrap the sources and present the offers that
  are available." The controller's calls: the filters (max price, rooms, source), the one sort, hiding gone rows, and
  the two marked above.

## Outcome (2026-12-02)

Built. `GET /api/listings?q=&maxPrice=&rooms=&source=&sort=` leaves gone rows out, matches every word over the title,
location and card text with `fold()` (now in `api/src/lib/fold.ts`), drops unknown prices and rooms under a filter and
sorts newest, price either way or €/m² (unknowns last). The Listings head band is the search: Search and Max price,
Rooms toggles (`web/src/components/ui/ToggleGroup.tsx`, unguarded), Source, Sort, then the count and Refresh. The search
lives in the address and in `localStorage` (`web/src/lib/search.ts`); `navigate()` keeps the query. Enter applies at
once, typing after 300 ms; a max price of zero or less is never sent. The VatMarker title is unslopped, and in the
table `+TVA` now stacks under the price and the €/m², which fixes its overprint at 1280 px.

Deviations: the table's `+TVA` stacking touches `ListingsTable.tsx` beyond the empty state (asked for by the controller);
Refresh moved to the end of the filter row; `extract.test.ts` imports `fold` from its new home; the demo seed has no
"Girocului" row, so one was inserted by hand into the scratch database for the live check. `npm run check` exit 0.
Open finding: `e2e` "counts and gaps at 1280x800" still fails on the Saved tab (`+TVA` over the €/m² cell, −18 px);
`SavedTable.tsx` was off limits. Shots: [verify/2026-12-02-search/](../../verify/2026-12-02-search/).
