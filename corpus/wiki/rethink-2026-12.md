---
summary: The 2026-12-02 rethink. One flow, type what you want and see the listings on offer. Verdict B, a website that reads a database the owner refreshes from their own computer, where `npm run refresh` runs the scrapers and imports through a token-guarded endpoint and Claude Code (the owner's subscription) drives it from a copied prompt. Dropped, the Sources tab, the server's Refresh, the Report button, imobiliare.ro's search and hitchmosher, and (the owner's answer of 2026-12-02) the Saved tab with Fill the gaps, replaced by a star on each listing, so Chromium leaves the image. Briefs 37 to 46, vps-deploy 53 and 54, wicket 24.
updated: 2026-12-02
---

# The rethink of December 2026

The owner, 2026-12-02: "Can you rethink ro-housing to make it more easy-to-use and drop unneded features. What i want
from him is to specify my description or keywords, he will scrap the sources and present the offers that are available.
I can scrape with claude and just insert into the database too, and make it like a read-only website if this is a better
and easier approach. Can you also make a button that gives a prompt to refresh the database? Should be somehow agentic
using personal subscription for data-polling."

The owner left the architecture to us ("if this is a better and easier approach"). This page records the call and why.

## What the app is today (local main, 2026-12-02)

- **Screens.** A sign-in page (a local account or Sign in with Ward). Three tabs, a bottom bar on a phone:
  - **Listings**: Refresh, a source filter, sort and order, the count, and a table with a `new` mark, a ring on stale
    rows, a price-history line and Save on each row.
  - **Saved**: paste one listing's link, Fetch details reads the page into a draft, the owner confirms each field,
    Fill the gaps asks Wicket for empty ones, and the apartment goes into a shortlist table with notes.
  - **Sources**: a search URL and a tick box per site, with each site's last run.
  - The header holds the Report button (hidden on the VPS since brief 33) and the account dialog (theme, Link Ward).
- **Sources.** Ten adapters. storia.ro (Playwright), foxfort, blitz and agentie-imobiliare-timisoara (plain fetch,
  verified when built), apostu, primum and district (plain fetch, never re-verified) and imobiliare.ro's RSS feed
  (title and link only) work. imobiliare.ro's search answers 403 or a DataDome CAPTCHA since 2026-10-16 and starts
  unticked since brief 34. hitchmosher is off by the owner's choice; its URL is stale.
- **Server work.** Nothing on a timer. Refresh runs every ticked adapter in turn inside its own request. Fetch details
  tries a plain fetch, then headless Chromium. Fill the gaps calls Wicket. The API sleeps through Sablier 15 minutes
  after its last request, runs in a container capped at 1 CPU and 1 GiB, and its image carries Chromium's headless
  shell (layers shared with newspapper and gazette).
- **What runs where.** Everything runs on the VPS. A local run is for development, and for the Report button.
- **What the owner uses.** The ask names one flow. Nothing in the repo says whether Saved is used, and the VPS
  database can't be read from here.

## The one flow

Open the app and see one screen: a search box, a max price, rooms (1, 2, 3, 4+, several at once), a source and a sort,
newest first by default. Every word in the box must appear in the title, the area or the card's text, with accents and
case ignored. The list holds what is on offer now: a listing that a finished refresh no longer saw is hidden. Beside
them, a **Refresh prompt** button. "Timișoara only" stays, so the area is a neighbourhood, and the words cover it.

## The verdict: B

| | A. Scrapers stay on the VPS | B. Read-only site, refreshed from the owner's computer | C. Both |
|---|---|---|---|
| Memory and disk on the box | Chromium adds 100 to 190 MiB inside the 1 GiB cap during a refresh; idle, the API sleeps | Nothing scrapes on the box; once Saved goes too, no Chromium in the image. Idle is the same (it sleeps), and the disk saving is small (the layers are shared) | As A |
| Sites that block | Measured on 2026-11-04: every site answered the VPS as it answered the laptop | The same: imobiliare.ro refuses the laptop too | No gain |
| Freshness | One press, from any device, the Android phone included | Needs the laptop | Both |
| Manual steps | Press Refresh | Press Refresh prompt, paste into Claude Code (or run `npm run refresh`) | Two ways to learn |
| A source breaks | EMPTY on Refresh, then a brief and a server deploy | Claude fixes the adapter in the same session; the scraper never ships, so no deploy | Two paths to keep right |
| Terms of use | The same requests at personal volume either way; B sends them from the owner's own connection | | |
| Code | Today's | The server keeps a read path and one import route | The most |

**B, because** the owner asked for the agentic refresh outright, a broken scraper gets fixed where it runs without a
deploy, and the server shrinks to a read view plus one import route. **The cost** is no refresh from the phone. It is
not a close call: no source works only from the server, and none works only from the laptop.

**Not C.** It keeps two refresh paths and Chromium on the box for no source that needs them. Its premise, "Claude
handles the hard ones like imobiliare", fails: Claude Code's fetch is a plain request, which gets Cloudflare's 403, and
driving a real browser through DataDome is getting past a bot check, which "Blocked means blocked"
([decisions](../../docs/decisions.md)) rules out. The RSS feed stays imobiliare's way in. It has no prices, so a max
price hides its rows, and they go about a day after they leave the feed: imobiliare.ro stays a thin source. "Blocked
means blocked" stands (the controller, 2026-12-02): getting past a bot check is not something this app does.

## What "scrape with Claude" means here

The agent drives and code reads. `npm run refresh` runs the repo's adapters, which parse each page with fixed rules,
and posts JSON to the import route. A model never reads listing pages to produce listings: in the 2026-11-04 research a
model invented a flat on a CAPTCHA page, and storia.ro's `robots.txt` says `Content-Signal: search=yes, ai-input=no`.
Claude's part is to run the command, read the per-source summary, fix an adapter that broke (reading a site's page only
where its `robots.txt` allows AI input), run that source again, commit locally and report.

## The Refresh prompt button

A page can't start a process on the owner's computer, so a button can only hand over text. It opens a dialog with the
prompt and a Copy button; the owner pastes it into Claude Code in the ro-housing checkout, which uses the subscription.
The prompt carries the search on screen, each source's last run, the link back to the results and the command, never
the token. The steps Claude follows live in the repo as `docs/refresh.md`, so they are versioned and reviewed.

Rejected: a downloadable `.md` file (the same text, plus a file to find), and a script that calls `claude -p` (the page
can't run it either, and an unattended run would need standing permission to edit and commit). `npm run refresh` alone
needs no subscription, so a cron on the laptop could run it later if the owner wants polling.

## The import (brief 37)

- `POST /api/import`, one source per request, `Authorization: Bearer` with `RO_HOUSING_IMPORT_TOKEN`. The route doesn't
  exist without the variable, and the token opens this route only.
- Upsert by source and the listing's id on that source. `first_seen` is kept. A price-history row is added only for a
  new listing or a changed price, so sending the same body twice changes no row.
- **Gone.** Set only after a run that worked, read every page (`complete`) and found at least one listing; cleared when
  the listing is seen again. An empty run stays a warning and marks nothing. Changing a source's search URL changes what
  counts as on offer for it: listings outside the new URL go on its next complete run and come back if it widens.
- A source id the server hasn't seen gets its row on its first import, so an adapter added later needs no server change.
- URLs must be http or https, since the table renders them as links. The card's text comes in for the search.

## Keep

- Sign-in, Ward and the local account: the listings are other sites' content, and the import needs a guard anyway.
- The table and the design: islands, the mono face, the `new` mark, `+TVA`, the price-history line, the ring on rows
  from sources whose runs aren't complete, the line naming a failed source.
- The account dialog with the theme switch and Link Ward. The Host and Origin checks, the code structure, the harness.
- The adapters for storia, foxfort, blitz, agentie-imobiliare-timisoara, apostu, primum, district and the RSS feed,
  run on the owner's computer.

## Drop

| What | Why | What goes | Brief |
|---|---|---|---|
| The Sources tab | The hardest part to use: a URL per site, pasted by hand | `SourcesPage`, `PUT /api/sources/:id`; the URLs move to `api/src/scrape/sources.json`; the `search_url` and `enabled` columns stay, unread | 38, 43 |
| Refresh on the server, its result strip | Refreshing moves to the owner's computer | `features/refresh`, the button and the strip | 43 |
| Sort and order as two selects; sorting by m² or last seen | One sort with four orders is enough to scan | The order select | 40 |
| Dimming rows a finished run no longer saw | The owner wants what is on offer | They are hidden | 40 |
| The Report button and `issues/` | Hidden on the VPS since brief 33; the owner talks to Claude Code directly | `features/issues`, the button, the folder, two settings. Old reports on the box stay | 42 |
| imobiliare.ro's search adapter | Blocked since 2026-10-16 | The adapter, its source row and its listings | 43 |
| hitchmosher.ro | Off by the owner's choice, stale URL | The adapter and its source row | 43 |
| The Saved tab, Fetch details, Fill the gaps (the owner, 2026-12-02: "Star instead") | The ask doesn't name it; it is the last page fetching on the server | A star on each listing in its place (44); the code goes, the `saved` table is dumped and kept unread (45); then the scrapers and Chromium leave the image (46) | 44, 45, 46 |

## Order

37 the import (server, adds only), 38 `npm run refresh` (local), 39 every page of a search, 40 the search screen,
41 the Refresh prompt button, 42 the Report button goes, 43 Refresh and Sources go, 44 a star on each listing, 45 Saved
and Fill the gaps go, 46 the scrapers leave the image. 43 waits for the owner's first live refresh through
`npm run refresh`, logged in [log.md](../log.md), so a rollout never removes the old way before the new one has worked
once.

## Other repos

- **vps-deploy 53**, before 37 deploys: `RO_HOUSING_IMPORT_TOKEN` made by its setup script and passed in the
  ro-housing stack's environment.
- **vps-deploy 54**, after 42, 45 and 46: the persistent-state note stops naming `issues/`, `WICKET_URL` and
  `WICKET_TOKEN` leave the stack, ro-housing leaves the Wicket callers, and the description and runbooks stop naming
  Chromium for ro-housing. Removing the `ro-housing=` pair from the box's Wicket tokens is its owner step.
- **wicket 24**, after 45: its docs and wiki stop naming ro-housing as a caller.

## Revisit when

- The owner wants refreshes without the laptop: a cron running `npm run refresh`, or scrapers on the server again.
- The words should narrow what is scraped: each adapter builds its search URL from the search.
- A site starts refusing the laptop but not the server.
