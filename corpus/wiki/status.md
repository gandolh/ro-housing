---
summary: Where ro-housing's work stands on 2026-11-04, per area. The 2026-10-20 sweep's fixes built 2026-10-27 and the Host check 2026-10-28; on 2026-11-04 the Firecrawl research closed (01) and briefs 13 to 17 and 19 were built (hitchmosher note, extractor rules, empty-Refresh warning, imobiliare's RSS feed, ready for the VPS with sign-in and a container, the container running built JavaScript). The owner deployed it on 2026-11-05 and linked Ward. 18, Fill the gaps through Wicket, built 2026-11-05, not deployed: it needs ro-housing's Wicket token in vps-deploy's secrets. 20, every hop of a fetch checked and Chromium kept off local addresses, built 2026-11-06, not deployed. 25, the redesign "The console, re-ruled", built 2026-11-13, awaits a deploy (`deploy`). 26, a refresh and a Wicket poll aborted on shutdown, built 2026-11-13, awaits a deploy (`server`).
updated: 2026-12-09
---

# Status: 2026-11-04

Pushed through `bfce142` (2026-11-01); the 2026-11-04 commits are on local main, not pushed. Brief numbering restarted at 01 on 2026-11-02 (see
[log.md](../log.md)); project knowledge is in [docs/](../../docs/README.md), the session record in
[docs/worklog.md](../../docs/worklog.md).

Brief 21 (Base UI 1.9.0) was built on 2026-11-10 and awaits a deploy; see [log.md](../log.md).
Brief 22 (the house style and quality harness) was built on 2026-11-11: `npm run check` and `npm run check:fast` run both projects; the temporary exceptions are in [docs/decisions.md](../../docs/decisions.md). Awaits a deploy.
Brief 23 (Base UI by the conventions, and a Light/Dark/System theme) was built on 2026-11-11 and awaits a deploy; see [log.md](../log.md).
Brief 24 (the server in the code structure: features, plugins, zod schemas on every route, one error handler) was built on 2026-11-12 and awaits a deploy (`server`); see [log.md](../log.md) and [docs/decisions.md](../../docs/decisions.md).
Brief 25 (the redesign: warm paper, Source Code Pro, islands, a bottom bar on a phone, Playwright in the root harness) was built on 2026-11-13 and awaits a deploy (`deploy`); see [log.md](../log.md) and [docs/design.md](../../docs/design.md).
Brief 27 (ward-auth 1.1.0: the password on Ward link, look-alike usernames refused) was built on 2026-11-19 and awaits a deploy (`all`); see [log.md](../log.md).
Brief 29 (the Chromium layers shared with newspapper and gazette on a pinned base, `MALLOC_ARENA_MAX=2`) was built on 2026-11-24 and awaits a deploy (`server`); see [log.md](../log.md).

Brief 32 (the colour mode kept under `ro-housing.theme`, the bare `theme` read once) was built on 2026-11-26 and awaits a deploy (`deploy`); see [log.md](../log.md).
Brief 47 (the theme store and its boot script from the vendored theme library, theme 1.0.0) was built on 2026-12-05 and awaits a deploy (`deploy`); see [log.md](../log.md).

The rethink (2026-12-02): [rethink-2026-12.md](rethink-2026-12.md) records the verdict (a read-only site refreshed from
the owner's computer through an import), the drop list and briefs 37 to 46 (the owner chose a star over the Saved tab
the same day).
Brief 37 (`POST /api/import`, token-guarded, with `gone_at` and `card_text`) was built on 2026-12-02 and awaits a
deploy (`server`) after vps-deploy 53's setup writes `RO_HOUSING_IMPORT_TOKEN`; see [log.md](../log.md).
Brief 38 (`npm run refresh` on the owner's computer, then `api/src/scrape/`, in `scraper/` since brief 46, `docs/refresh.md`) was built on 2026-12-02;
no deploy. Its first live run is an owner step, after 37 is live: the settings file `~/.config/ro-housing/env`, the
live search URLs copied into `scraper/src/scrape/sources.json`, then `npm run refresh`; see [log.md](../log.md).

Brief 39 (paging, 2026-12-02): `npm run refresh` reads every page of storia.ro and the RSS feed and sends
`complete: true` for them; the other six sources have no `pageUrl` yet and stay incomplete, so only those two can mark
listings gone. See [log.md](../log.md).

Brief 40 (2026-12-02): the Listings tab is a search (words, max price, rooms, source, one sort; the address keeps it; gone rows hidden). It needs a `server` and `deploy` rollout (`node cli.ts ro-housing all`); see [log.md](../log.md).

Brief 41 (2026-12-02): Listings has a Refresh prompt button; its dialog holds a copyable prompt for Claude Code (search, results link, each source's last run, the command, no token). Web only: `node cli.ts ro-housing deploy`; see [log.md](../log.md).

Brief 44 (2026-12-02): each listing has a star toggle in place of Save, and Listings has a Starred filter (`starred=1`, gone listings included). New column `listings.starred_at`; needs `node cli.ts ro-housing all`; see [log.md](../log.md).

Brief 43 (2026-12-05): the Refresh button, `POST /api/refresh`, the Sources tab, `PUT /api/sources/:id` and the imobiliare.ro search and hitchmosher.ro adapters are gone; `user_version` 3 deletes those two sources' rows and listings. Built and checked on a Docker copy of the box, not after a live `npm run refresh` (the owner's call, 2026-12-05). Needs `node cli.ts ro-housing all`; see [log.md](../log.md).

Brief 45 (2026-12-05): the Saved tab, Fetch details and Fill the gaps are gone, and the app is one screen with no tab bar; the `saved` table stays in an existing database, unread. The app reads no Wicket setting. Checked on the Docker copy of the box with owner step 1's dump; needs the dump, then `node cli.ts ro-housing all`; see [log.md](../log.md).

Brief 49 (2026-12-09): the card wraps its price row, the Source badge shows the display name, the compose file has no memory or task caps; see [log.md](../log.md).
Brief 46 (2026-12-09): the scrapers and `npm run refresh` are a third npm project, `scraper/`, and the server image holds no Chromium; the API no longer seeds sources at boot (an import makes each row). Needs `npm ci --prefix scraper` in the checkout, then `node cli.ts ro-housing server`, then vps-deploy 54; see [log.md](../log.md).

Brief 36 (research, 2026-12-01): [ai-tells.md](ai-tells.md) lists what an unslop pass would change in the UI text and look; the rethink's briefs took most rows with their screens, and [brief 48](../briefs/done/48-unslop-the-ui.md) (2026-12-05) built the last two (the gate's Retry, the 500 text) and kept the six owner calls.

## By area

- **On the VPS: ready, not deployed** (2026-11-04). Sign-in (a seeded local account or Sign in
  with Ward, no sign-up), the app at `/ro-housing/`, the API at `/ro-housing-api`, a container on
  `127.0.0.1:8809` capped at 1 CPU (the 1 GiB memory cap went with brief 49, 2026-12-09) ([17](../briefs/done/17-ready-for-the-vps.md),
  [docs/owner-setup.md](../../docs/owner-setup.md)). Local development signs in too. The image
  compiles the API with tsc and runs `node dist/server.js`, no tsx: idle about 112 MiB in
  `docker stats`, down from about 160 ([19](../briefs/done/19-the-api-runs-built-javascript.md)).
- **API safety** (2026-10-27, 2026-10-28). No CORS; another site's `Origin` gets 403, and so does
  any `Host` but the local names, which closes DNS rebinding at port 3000
  ([docs/decisions.md](../../docs/decisions.md)).
- **Fetching on someone else's say-so** (2026-11-06, not deployed). Every plain fetch follows
  redirects by hand, checks each hop and connects only to a checked public address; Chromium
  refuses local addresses on first requests and redirect hops, but resolves names itself, so
  rebinding stays open there ([20](../briefs/done/20-every-hop-of-a-fetch-is-checked.md),
  [docs/decisions.md](../../docs/decisions.md)).
- **Prices** (2026-10-27). Every adapter reads the price with `extractPriceEur()`, skipping the
  floor number, "Preț vechi" and discounts; the Saved form reads decimals; "+ TVA" prices carry a
  flag and a "+TVA" mark ([docs/adapters.md](../../docs/adapters.md)).
- **Single listing pages** (2026-11-04). The extractor reads a price from JSON-LD offers and from a
  bare line under the title, and keeps a zone on its line
  ([14](../briefs/done/14-extractor-price-and-zone-rules.md)).
- **Listings and staleness** (2026-10-27, 2026-11-04, 2026-12-05). Stale rows come from each source's last run;
  a source whose last run failed is named in the head band. There is no Refresh button since brief 43: listings
  arrive through `npm run refresh` and the import ([43](../briefs/done/43-refresh-and-sources-leave-the-server.md)).
- **Web app resilience** (2026-10-27). With the API down Listings shows "Can't reach the API" with Retry.
- **Scraping** (2026-10-27, 2026-12-09). A failed or disconnected Chromium is relaunched on the next call. Since
  brief 46 the scrapers live in `scraper/`, on the owner's computer only; the server's image holds no Chromium
  ([46](../briefs/done/46-the-scrapers-leave-the-server-image.md)).
- **imobiliare.ro's RSS feed** (2026-11-04). A source that lists new Timișoara flats for sale,
  title and link only, once per `npm run refresh`; no listing page fetched
  ([16](../briefs/done/16-imobiliare-rss-feed.md)). imobiliare.ro's search page, which answers 403, lost its
  adapter and its rows on 2026-12-05 ([43](../briefs/done/43-refresh-and-sources-leave-the-server.md)).
- **The Report button** (2026-12-02). Dropped: the button, the issue routes, the two settings and
  `docs/issues.md` are gone; reports already on the box stay
  ([42](../briefs/done/42-the-report-button-goes.md)).
- **hitchmosher.ro** (2026-12-05). Removed with its rows; it had been off by the owner's choice with a stale
  search URL ([13](../briefs/done/13-hitchmosher-stale-search-url-note.md),
  [43](../briefs/done/43-refresh-and-sources-leave-the-server.md)).
- **Research** (2026-11-04). [01](../briefs/done/01-research-firecrawl-and-ollama.md) closed: no
  Firecrawl (too heavy here; [docs/research-firecrawl-ollama.md](../../docs/research-firecrawl-ollama.md)
  says what it would take on a bigger machine), a model only on request (brief 18).
- **Fill the gaps and the Saved tab** (2026-12-05). Gone with brief 45
  ([45](../briefs/done/45-saved-and-fill-the-gaps-go.md)): the star on Listings is the shortlist, and the app calls
  no model. The `saved` table stays in the box's database, unread, until the owner has a dump.

## Open

Filed 2026-11-04 from the owner's grill, numbered in build order (numbering continues after the old
12, see [CLAUDE.md](../CLAUDE.md)):

- imobiliare's own price element, once its bot check lifts.

## Owner steps (2026-11-05, 2026-11-06)

Done by 2026-11-05, per vps-deploy's log: production Ward's app and client, the deploy, the
account in the container, the grant and "Link Ward", the seed command as `node dist/seed.js`, and
the brief-board sync.

- Brief 20: `node cli.ts ro-housing all` from vps-deploy (no new setting).
- Fill the gaps: dropped with brief 45 (2026-12-05); no Wicket token to add. Before the deploy, dump the
  `saved` table (brief 45's owner step 1).
- Ward's local seed: add the `ro-housing` entry to `APPS` in wzd_auth's
  `infrastructure/local/seed.mjs` (the line is in owner-setup, "Local development").
- With Docker Desktop up: walk a local Ward sign-in and "Link Ward" once (Local development,
  step 5). Building and checking the container (step 3) is optional now: brief 19 did it.
- The README's images were retaken from the demo seed on 2026-12-05 (brief 45).
- Optional: `ollama rm qwen2.5:3b llama3.2:3b` frees the 3.9 GB pulled for the research.
- Answer [open-questions.md](open-questions.md).
