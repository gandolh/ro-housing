# Brief 49: Long values stay inside the listings, and the container drops its Chromium-sized caps

**Depends on:** brief 46 (Chromium left the image, the demo seed adds its own sources).
**Builder:** Sonnet. One component, one seed, one compose file.
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Promoted 2026-12-09 from [the todo](../../todos/the-listings-overflow-with-long-values.md).

## Context

Found 2026-12-05 by `npm run test:e2e`, then checked again in today's code:

- `CardItem` in [ListingsTable.tsx](../../../web/src/components/ListingsTable.tsx) puts the price, the price per m² and
  a 72-pixel price history on one `flex` row with no wrap. "125.000 €" with "1.838 €/m²" pushes the history out, so the
  page is 372 wide at 360 (`floor.spec.ts`, "no sideways scroll at 360: Listings").
- The table's Source cell shows the raw `sourceId`. A source with a long name runs into the Rooms cell on a row
  with no rooms: a cell gap of 2.8 px at 1024 (`shots.spec.ts`, "counts and gaps").
- The compose file's `mem_limit: 1g`, `memswap_limit: 1g` and `pids_limit: 256` were sized for Chromium, which brief 46
  took out of the image. The owner's rule (2026-11-24): reduce what an app uses rather than cap each container; only
  imbatranimOS keeps a cap.

## Decisions

All settled, none open. They are the controller's calls on 2026-12-09.

- **The phone card's first row wraps.** The row holding the price, the price per m² and the history gets `flex-wrap`
  with a row gap. When the three don't fit, the history drops onto its own line. Nothing truncates.
- **The table's Source badge shows the source's display name**, from the sources list the table already receives, and
  falls back to the id when the source is missing. The id goes in the badge's `title`. The Source column's width in
  `COLS` grows (136 at full, 120 at mid); a display name still wider than that wraps inside the badge and never overlaps
  the next cell. The card's badge does the same.
- **The demo seed shows the fault.** `docs/images/demo-seed.mjs` gets three rows: "125.000 €" over "1.838 €/m²", a
  "+ TVA" price, and a row with no rooms, size or price from the longest-named source, `agentie-imo-tm`
  ("agentie-imobiliare-timisoara.ro"). Both e2e checks were seen failing on that data before the fix.
- **The compose caps go.** `mem_limit`, `memswap_limit` and `pids_limit` leave `infrastructure/docker-compose.yml`;
  `cpus`, `init` and the healthcheck stay. Docs that name the 1 GiB cap are updated.
- No other UI change, no copy change except the badge's text.

## Steps

1. Wrap the card row; show the display name in both badges; widen `COLS`; add a unit test for the badge.
2. Add the three rows to the demo seed; run the two e2e checks on a scratch database before and after.
3. Remove the three caps; update `docs/owner-setup.md`, the README and `wiki/status.md`.

## Files you OWN

- `web/src/components/ListingsTable.tsx` and its new test, `docs/images/demo-seed.mjs`,
  `infrastructure/docker-compose.yml`, `docs/owner-setup.md`, `docs/testing.md`, `README.md`.
- Corpus: this brief, the todo, [status.md](../../wiki/status.md), [log.md](../../log.md).

## Acceptance

- [ ] On the seeded scratch database, "no sideways scroll at 360: Listings" and "counts and gaps" pass at every size;
      both failed before the change.
- [ ] The badge test fails on the old code and passes now.
- [ ] The compose file has no `mem_limit`, `memswap_limit` or `pids_limit`.
- [ ] `npm run check` exits 0; `bash corpus/lint.sh` passes.

## Owner steps

- `node cli.ts ro-housing server` from vps-deploy: the web and the compose file both changed. Brief 46's server deploy
  is still pending, so they go out together.

## Outcome (2026-12-09)

Built as briefed. Before the change, on a scratch database seeded with the new rows, the card was 372 wide at 360 and the
table's tightest gap was 2.8 px at 1024; after, the two checks pass at every size (the tightest gap is 16 px). The
longest display name wraps onto three lines in its 120 px column at 1024 and sits on fewer lines at 1280. The new
`ListingsTable.test.tsx` fails on the old code and passes now.

**Ticket:** ro-housing-49, moved to Ready for deploy.
**Commits:** `7a07fc1` (promotion) and `ece4b9b` (code), plus this closeout.
**Checks run:** `npm run check` (exit 0); the two e2e checks on the scratch database; `bash corpus/lint.sh`.
**Checks skipped:** the image build and the deploy.
**Owner steps:** `node cli.ts ro-housing server` from vps-deploy, with brief 46's pending deploy.
