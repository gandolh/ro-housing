---
title: The listings overflow with long values
created: 2026-12-05
status: promoted
tags: [fix, web]
---

Found 2026-12-05 by `npm run test:e2e` against a Docker copy of the box, while building
[brief 43](../briefs/done/43-refresh-and-sources-leave-the-server.md). The copy held two storia.ro-style rows, two
foxfort.ro rows with "+ TVA" prices and two RSS-feed rows with no rooms, size or price. Neither fault comes from brief
43: it did not touch the card or the table.

- **The phone card at 360 wide.** `CardItem` in `web/src/components/ListingsTable.tsx` puts the price, the price per
  m² and a 72-pixel price history on one `flex` row with no wrap. "125.000 €" with "1.838 €/m²" pushes the history to
  372, so the page scrolls sideways (`floor.spec.ts`, "no sideways scroll at 360: Listings").
- **The table at 1024 and 1280.** The `imobiliare-feed` badge is wider than its column, so on a row with no rooms it
  runs into the Rooms cell: the tightest gap is -4.4 at 1024 and 3.6 at 1280 (`shots.spec.ts`, "counts and gaps").

Fix: let the card's first row wrap (or drop the history to its own line under 380), and give the Source column room
for its longest id or show the source's display name shortened. Then the two e2e checks pass on the same data.

Promoted 2026-12-09 to [brief 49](../briefs/todo/49-long-values-stay-inside-the-listings.md).
