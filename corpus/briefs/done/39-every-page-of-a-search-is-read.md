# Brief 39: The scrapers read every page of a search, so a finished run can mark listings gone

**Depends on:** 38.
**Builder:** Sonnet (per-adapter paging with fixtures).
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Filed 2026-12-02 from the owner's ask to rethink ro-housing; design record:
[wiki/rethink-2026-12.md](../../wiki/rethink-2026-12.md).

## Context

The owner, 2026-12-02: "he will scrap the sources and present the offers that are available."

To show what is on offer, the app has to know when a listing has left. Brief 37 marks a source's missing listings gone
only after a run that read every page of the search (`complete`). Today every adapter reads page 1 only: paging is
"optional and best-effort" in [docs/adapters.md](../../../docs/adapters.md), "The contract", and none does it (for
example [foxfort.ts](../../../api/src/adapters/foxfort.ts) loads one page). Brief 38's `npm run refresh` sends
`complete: false` for every source, so nothing is ever marked gone. storia's paging, `?page=N`, is already written in
docs/adapters.md.

## Decisions

All settled. None of them is open.

- **The contract.** `Adapter` ([types.ts](../../../api/src/adapters/types.ts)) gains an optional
  `pageUrl(searchUrl, n)` giving page `n` (2 and up). The loop in `api/src/scrape/run.ts` scrapes page 1, then
  `pageUrl(searchUrl, 2)` and on, and stops when there is no `pageUrl`, when a page adds no listing this run hasn't
  seen (sites often answer a page past the end with the last page or the first), or after page 10.
- **`complete`** is true when the adapter has a `pageUrl` and the loop stopped for running out of new listings. The
  cap or a missing `pageUrl` gives false. A throw on page 1 fails the source, as today. A throw on page 2 or later
  (some sites answer 404 past their last page) ends the paging with what was read, as `ok` with `complete: false`, so
  nothing is marked gone on a guess.
- **The cap** is 10 pages, about 300 listings a source, with 2 s between two pages of one site. Sites still run one
  after the other.
- **The RSS feed** reports `complete: true`: one document is the whole feed. Its rows go when they leave the feed,
  which for this source means "no longer new", as docs/adapters.md says for the dimming today.
- **storia.ro** gets `?page=N` from docs/adapters.md, tested on a made-up fixture. Don't fetch storia pages into the
  conversation: its `robots.txt` says `ai-input=no`.
- **The other six** (foxfort, blitz, agentie-imobiliare-timisoara, apostu, primum, district): read each site's
  `robots.txt` first. Where it allows AI input, make at most two plain requests (page 1, then page 2) to find the
  paging pattern, and keep them as trimmed fixtures with no agent names or phone numbers. A site whose pattern you
  can't find keeps no `pageUrl` and stays incomplete; docs/adapters.md says so. No selector changes in this brief.

## Files you OWN

- `api/src/adapters/types.ts`, each adapter file (only `pageUrl`), their tests and fixtures (new where none exist)
- `api/src/scrape/run.ts` and its test
- `docs/adapters.md`, `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- `api/src/features/`, `web/`, the adapters' parsing, other repos.

## Steps

1. `pageUrl` on the contract; the loop, the pause, the stop rules and `complete` in `run.ts`.
2. Loop tests with a fake adapter: stops when a page adds nothing new (complete), stops at page 10 (incomplete), no
   `pageUrl` (incomplete), the feed (complete), a throw on page 1 fails the source, a throw on page 3 keeps pages 1
   and 2 as `ok` and incomplete.
3. storia's `pageUrl` and its test.
4. Each of the six: `robots.txt`, then at most two requests, a fixture and a `pageUrl` test, or a note that it has none.
5. docs/adapters.md: the contract, each site's paging, and which sites stay incomplete.

## Acceptance

- [ ] `npm run check` exits 0.
- [ ] The loop and `pageUrl` tests pass.
- [ ] No more than two requests to any one site while building, none to storia.ro, and no full `npm run refresh`.
- [ ] `bash corpus/lint.sh` passes.

## Owner steps

- No deploy: this is the command on the owner's computer. The next `npm run refresh` reads every page; listings it
  no longer finds are marked gone and stop showing once brief 40 is live.

## Owner decisions

- None asked. The cap, the pause and the stop rule are the controller's calls.

## Outcome (2026-12-02)

Built at 3c8e758 and 2d20f2d. `Adapter` gains optional `pageUrl(searchUrl, n)` and `wholeFeed`; `readSearch()` in
`api/src/scrape/run.ts` reads page 1, then page 2 and on with a 2 s pause (injectable as `deps.pause`), and stops when a
page adds nothing new (complete), at page 10 or with no `pageUrl` (incomplete), or when page 2 or later throws (ok,
incomplete). An empty page 1 is incomplete and page 2 is not asked for. A throw on page 1 fails the source. storia.ro
has `?page=N` and the RSS feed is `wholeFeed`, so both send `complete: true`.

Deviation: the six other sites (foxfort, blitz, agentie-imobiliare-timisoara, apostu, primum, district) got no
`pageUrl` and no fixtures. This run allowed no network calls to listing sites, so step 4's `robots.txt` read and two
requests were not made; docs/adapters.md lists them as never complete until someone finds each pattern. Until then only
storia.ro and the feed can mark listings gone.

Tests: 8 new in `scrape/run.test.ts` (new-listing stop with pauses, cap, no `pageUrl`, empty page 1, feed, page 1
throw, page 3 throw, storia's address and the feed flag). `npm run check` exit 0; `bash corpus/lint.sh` exit 0. No
request was made to any site.
