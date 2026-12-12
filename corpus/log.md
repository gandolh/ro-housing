# Log

## [2026-10-21] todo | Briefs 01-10 filed from the 2026-10-20 improvement sweep

The corpus starts here, small (see [CLAUDE.md](CLAUDE.md)), to hold the briefs the owner asked for:
every Now and Next item of the 2026-10-20 sweep. Two finders read the API and the web app; every
item was re-read against the code and the price parsers were run on real input. No listing site
was fetched, and no brief suggests getting past a site's bot check ("Blocked means blocked" in
docs/decisions.md). Checks: tsc clean in both packages, tests 88/88 (api) and 40/40 (web).
16 raw findings, none dropped, filed as 10 briefs. Listed in [wiki/status.md](wiki/status.md).

## [2026-10-27] done | Brief 01: Close the API to other websites

CORS is removed and a hook in `api/src/lib/origin.ts` answers 403 to any request whose `Origin`
names another site; the app's own origins (Vite on 5173, as `127.0.0.1` or `localhost`) and
requests with no `Origin` pass. `WEB_ORIGINS` overrides the list. Code d58329c. Checks: api 97/97,
tsc clean; on a throwaway copy evil.example got 403 direct and through the Vite proxy, and the app's
own writes from Chrome got 200. Decision recorded in docs/decisions.md.

## [2026-10-27] done | Brief 02: Adapters read the price, not the numbers before it

One shared `extractPriceEur()` in `normalize.ts` replaces the eight adapters' loose regex: a price
token starting at a fresh number, 5,000-5,000,000 €, not €/m², not the "Preț vechi" amount, first
one wins. "Etaj 2 89.000 €" now gives 89000 and "Strada Aradului 12 299 000 €" 299000. Open calls
settled and pinned in tests: a range gives its upper end; a space-grouped price over 1,000,000 €
loses its millions. Code fd14226. Checks: api 104/104, tsc clean, grep on the adapters.

## [2026-10-27] done | Brief 03: Don't take the crossed-out old price

The imobiliare adapter reads its price with `extractPriceEur` instead of the largest amount, so
"109.000 € 131.890 € Preț vechi 131.890 €" gives 109000; discounts and add-ons are skipped by label,
not only by the 5,000 € floor. `pickLargestPriceEur` is removed. Reading imobiliare's own price
element waits until its bot check lifts. Code 73aa338. Checks: api 107/107 (an adapter test on
made-up cards), tsc clean.

## [2026-10-27] done | Brief 04: The form's price field: decimals are not thousands

The Saved form's price parser drops the currency, then a one- or two-digit decimal part, then the
thousands separators, and refuses prices over 10,000,000 €. "72000.00" was 7200000 and is now
72000. Code 3c5c673. Checks: web 49/49, tsc -b and vite build clean.

## [2026-10-27] done | Brief 05: Staleness from each source's last run, and a failed Refresh says so

The Listings table dims a row against its source's last successful run, read from `/api/sources`
on every load (or, when that source's last run failed, its newest `lastSeen`), not against a click
time held in page state. The Age cell's title shows the last-seen time. A failed Refresh shows a
`role="alert"` line and changes no row. Code d031d1d. Checks: web 52/52, tsc -b clean.

## [2026-10-27] done | Brief 06: Keep the pages alive when switching tabs

The three tab panels are `keepMounted`, so an open draft, the Listings sort and filter, and a
running Refresh survive a tab switch. Sources, the one page whose data changes behind it, re-reads
its last runs each time it opens and keeps unsaved edits (outside the brief's file list, see its
outcome). The API refuses a second Refresh during a run with 409, and the page says so. Code
23b71aa. Checks: api 109/109, web 55/55, tsc clean, vite build clean.

## [2026-10-27] done | Brief 07: Show an error when the API is down, not an empty shortlist

A shared `ApiErrorNotice` (role="alert" plus Retry) replaces a page's list when its load fails, so a
stopped API reads "Can't reach the API: is it running?" instead of "Nothing saved yet"; the same
notice covers a failed Sources Save, which keeps the edits. The list calls in `api.ts` now throw
`ApiError`, so a proxy 502 is told apart from the API's own error. Code 95430d3. Checks: web 59/59,
tsc -b and vite build clean.

## [2026-10-27] done | Brief 08: A second "Fetch details" must not wipe the open draft

When the open draft has edits (notes included), a second Fetch details, Enter in the link box or a
"save" from Listings shows an inline question naming the edited fields, with Replace draft and
Keep editing; without edits it fetches at once. Asking, not merging, because the new link may be
another flat. Code 117f738. Checks: web 62/62, tsc -b and vite build clean.

## [2026-10-27] done | Brief 09: Recover from a failed or crashed Chromium without a restart

`lib/playwright.ts` drops its cached launch when the launch fails or the browser disconnects, so
storia and the Saved tab's browser fallback work again on the next call. Code 17893c8. Checks: api
114/114 (a launch stub failing once, then succeeding), tsc clean, and a close-and-relaunch on the
real local Chromium with no site opened.

## [2026-10-27] done | Brief 10: Mark "+ TVA" prices so €/m² compares like with like

The price readers note "+ TVA" / "fără TVA" on the amount they take, a `price_plus_vat` column on
`listings` and `saved` stores it (added to old databases at boot by the new `db/migrate.ts`), and
both tables show "+TVA" beside the price and €/m²; the Saved form has a tick box for it. No gross
price is computed, as the brief left that to the owner. The owner's database gets the column on the
API's next start. Code f8152b9. Checks: api 122/122, web 65/65, tsc clean, vite build clean, boots
on a copy of the owner's database and a Chrome pass on a throwaway copy.

## [2026-10-27] done | Briefs 01-10 built

All ten sweep briefs are in done/, each with a code commit and a record commit on main, not pushed.
One extra docs commit (8848481) put back the "What we'd revisit" heading that brief 01's edit had
dropped from docs/decisions.md. Several briefs touched files outside their lists (06, 07, 10), named in
their outcomes. Open question for the owner: DNS rebinding straight at port 3000 (brief 01).

## [2026-10-27] todo | Brief 11 filed: research Firecrawl and Ollama

The owner asked whether to self-host Firecrawl with Ollama, or only Ollama, to make scraping and
searching for listings easier. Brief 11 is a
research brief: it splits the question into finding listings, reading one listing and getting past
blocking sites, scores small models on this laptop's CPU (no GPU is visible to WSL) against the
layered extractor, and ends in a recommendation. The CAPTCHA decision bounds it; self-hosted
Firecrawl lacks the hosted service's anti-bot engine, which the brief asks to confirm.

## [2026-10-28] decision | A Host check against DNS rebinding

The owner answered the question brief 01 left open: yes, the API should check
the `Host` header so a page rebinding its name to 127.0.0.1 is refused. Brief 12
is to be written; its line is in [wiki/status.md](wiki/status.md).

## [2026-10-28] done | Brief 12: Refuse requests whose Host is not this machine

A second `onRequest` hook (`api/src/lib/host.ts`, before brief 01's Origin hook) answers 403 when
`Host` is missing or its hostname is not `localhost`, `127.0.0.1`, `[::1]` or the `HOST` address,
so a page rebinding its name to 127.0.0.1 is refused straight at port 3000. The port is not
compared. Vite's proxy shorthand sets `changeOrigin`, so the app's own requests arrive as
`127.0.0.1:<port>`. Code 4c25974. Checks: api 133/133, tsc clean, and a throwaway copy with a fresh
database: rebound Host 403 by curl, and in Chrome the Listings and Saved tabs load and a save works.

## [2026-10-28] paused | Brief 11: research Firecrawl and Ollama

Started after brief 12 and paused by the owner during step 2. `docs/research-firecrawl-ollama.md`
(982c5ef) holds what Firecrawl v2.11.0's guide and source say about the self-hosted build: no
Fire-engine, so plain Playwright and fetch only; six services, two of them with 8 GB and 4 GB
limits; `/search` uses SearXNG if set, else scrapes DuckDuckGo. No containers, models or site
requests were run, so there are no scores and no recommendation. The brief stays in todo with a
note on where it stopped.

## [2026-10-28] paused | Brief 11: research Firecrawl and Ollama, second pass

Resumed after brief 12 and paused again when the owner cut the run to three agents. c554454 adds
to `docs/research-firecrawl-ollama.md` the Firecrawl run (2.0 to 2.9 GiB idle, 403 from
imobiliare.ro, one call became up to seven requests, `/search` scraped DuckDuckGo into ten search
pages, JSON extraction only via Ollama's OpenAI-compatible endpoint), scores on seven pages
(extractor 67/70, `qwen2.5:3b` 67/70 with nothing invented, layered 69/70, Firecrawl +
`qwen2.5:3b` 40/70 with a flat invented on the CAPTCHA page), the search comparison, the table and
a provisional recommendation: no Firecrawl; two extractor rules and an "OK, 0" warning first; the
owner to decide on imobiliare's RSS feed; a model only as an opt-in button. A laptop restart
cleared `/tmp` midway, losing `llama3.2:3b`'s first answers. Still missing: `llama3.2:3b` and
`qwen2.5:7b` scores. The brief stays in todo with a note.

## [2026-10-31] maintenance | README images retaken; the README names the "+ TVA" mark

A README refresh pass with the readme-docs standard. The 2026-10-27 fixes changed the screens the desktop images show, so `hero.webp`, `saved.webp` and `sources.webp` were taken again from `docs/images/demo-seed.mjs` in a scratch clone. The two phone shots stay: one needs the staged scrape mock and the other a live bot check from imobiliare.ro, which the workspace cannot reach. The README now says a price quoted before VAT is marked "+ TVA". Checked: `npm install` and `npm run dev` in `api/` and `web/`; the API's install could not download Playwright's Chromium here (`cdn.playwright.dev` is blocked), which only scraping needs, and the API and the web app both started.

The corpus also got the parts corpus-flow's bootstrap names that it lacked: `routing.md`, `lint.sh` (which also writes the wiki catalog into `index.md`) and `todos/`. Wiki pages beyond `status.md` were not added, since `docs/` keeps the knowledge here by the owner's choice; `CLAUDE.md` says so. `bash corpus/lint.sh` passes.

## [2026-11-02] maintenance | Briefs reset

Part of an estate-wide reset. The eleven done briefs are deleted; their knowledge was already in
`docs/` (decisions, architecture, adapters, testing, the worklog). Brief numbering restarts at
01, and the open research brief 11 is now
[01](briefs/done/01-research-firecrawl-and-ollama.md). The old briefs read like the grilling that
fed the first corpus. The last commit that held them is `9bd7f41`: read one with
`git show 9bd7f41:corpus/briefs/done/02-adapter-price-token.md`. Brief numbers in the entries above
refer to that set. [wiki/status.md](wiki/status.md) is a per-area snapshot instead of one line per
brief, and `docs/worklog.md` gained a session for 2026-10-28 to 2026-11-02 (the Host check, the
research paused, this reset). Code comments no longer cite brief numbers.


## [2026-11-04] todo | Briefs 13-18 filed from the owner's grill

The owner settled the open work in a grill on 2026-11-04 (and said yes to imobiliare's RSS feed
on 2026-10-28). Research brief 01 closes: Firecrawl is not built, the two missing model scores are
dropped. Six briefs, numbered in build order and after the old 12, since numbering never restarts
now ([CLAUDE.md](CLAUDE.md)): 13 a note that hitchmosher.ro's search URL is stale (the source stays
off), 14 two extractor rules (proposal A), 15 a warning for a Refresh that returns 0 (proposal B),
16 imobiliare's RSS feed, title and link only (proposal C), 17 ready for the VPS (sign-in like
brief-board, `/ro-housing` and `/ro-housing-api`, port 8809, a capped container; no deploy), and 18
"Fill the gaps" through Wicket (proposal D), written but not to be built until Wicket exists.

## [2026-11-04] done | Brief 01: research Firecrawl and Ollama, closed

Closed with the owner's 2026-11-04 decisions. Firecrawl is not built: too expensive to run here.
`docs/research-firecrawl-ollama.md` is final: "provisional" is gone, the two unscored models are
marked dropped, the "To finish" list became an Outcome section mapping proposals A to D onto briefs
14, 15, 16 and 18, and a short "Firecrawl on a bigger machine" section gives the measured costs; the
README links to it. Decision "No Firecrawl; a model only on request" in docs/decisions.md. No code.
Check: `bash corpus/lint.sh`.

## [2026-11-04] done | Brief 13: hitchmosher.ro's default search URL is stale

`docs/adapters.md` says the hitchmosher.ro source is off by the owner's choice and its default
URL (`/en/apartments/for-sale`) has had no listing links in its HTML since 2026-10-28, and what
reviving it would take. Docs only. Check: `bash corpus/lint.sh`.

## [2026-11-04] done | Brief 14: two extractor rules, a price outside a "Preț" label and a zone on one line

The single-listing reader gains a JSON-LD layer for the price (`offers.price` in euro, below
storia, above the labels) and a bare price line within five lines under the `<h1>`, and its zone
match no longer crosses a line break. The hitchmosher fixture is hand-built from the research's
description: no listing page could be reached without a browser (three requests, then stopped).
Also keeps a label's "+ TVA" mark when JSON-LD gives the same amount. Checks: api tsc clean,
vitest 139/139.

## [2026-11-04] done | Brief 15: a Refresh that returns 0 listings is a warning

`sources.last_run_count` records each working run's count; a 0 answers
`warning: 'no listings found'`, shows as EMPTY in the Refresh summary with a line naming the
sources, says "found no listings" on Sources, and no longer becomes the staleness cutoff, so a
broken adapter doesn't dim its site's listings. Any 0 is flagged. Decision recorded. Checks: api
tsc clean, vitest 141/141; web tsc -b clean, vitest 68/68.

## [2026-11-04] done | Brief 16: new Timișoara flats from imobiliare.ro's RSS feed

A tenth source, `imobiliare-feed`, reads `https://www.imobiliare.ro/rss-listings.xml` once per
Refresh (a plain request naming the app, no cookies, browser or retry) and keeps Timișoara flats
for sale, title and link only; it starts enabled with its URL filled in and refuses any other
URL. One live run kept 66. Decision "imobiliare's RSS feed, title and link only" recorded next to
"Blocked means blocked". Checks: api tsc clean, vitest 147/147.

## [2026-11-04] done | Brief 17: ready for the VPS (sign-in, sub-path, container); not deployed

Sign-in like brief-board (ward-auth 0.7.0 vendored with wzd_auth's script, a seeded local account,
Sign in with Ward, no sign-up, no rename; sessions write), the app at `/ro-housing/` and the API at
`/ro-housing-api` with the Host and Origin checks also allowing `PUBLIC_ORIGIN`, a Debian container
with Chromium's headless shell on `127.0.0.1:8809`, the database and the Report files on `/data`,
caps of 1 CPU, 1 GiB, no swap, 256 tasks. `docs/owner-setup.md` has everything the vps-deploy stack
needs. The image wasn't built (Docker not reachable from WSL). Checks: api tsc clean, vitest
162/162; web tsc -b clean, vitest 73/73, vite build; a curl walk through Vite's proxy on a throwaway
database. Open questions in [wiki/open-questions.md](wiki/open-questions.md).

## [2026-11-04] maintenance | Briefs 01 and 13-17 built; 18 waits for Wicket

The run's briefs are done except 18 (Fill the gaps through Wicket), which stays in todo until Wicket
exists. All commits on main, not pushed, nothing deployed. Board: ro-housing-01 was moved to Done;
13 to 18 have no tickets (creating them was refused), so the owner's next sync files them.

## [2026-11-04] todo | Brief 18 updated with Wicket's API as built

Wicket was built (not deployed) the same day; its API page in the wicket repo adds to the quoted
contract: a strict body (only `messages` and `format`), `?wait` held to 25, 503 `queue_full` past 200
waiting jobs, a 404 for a job read as cancelled (a restart forgets jobs), answers kept 10 minutes,
a reason on cancelled jobs, and `WICKET_URL` on the VPS being the public `/wicket-api` address, not
the box's loopback. [Brief 18](briefs/done/18-fill-the-gaps-with-wicket.md) now says each, in its
context and its steps. Still write-only.

## [2026-11-04] todo | Brief 19: the API runs built JavaScript

From the owner's memory review of the VPS (vps-deploy's `memory-on-the-box` research): the apps on
the box run built JavaScript, not tsx, and start with `node` directly. ro-housing idled at about 200
MiB under tsx on the laptop, so this lands before its first deploy.

## [2026-11-04] done | Brief 19: the API runs built JavaScript, started by `node`

`npm run build` compiles `api/src/` to `api/dist/` with plain tsc (`tsconfig.build.json`,
`rewriteRelativeImportExtensions`, tests left out, `db/schema.sql` copied); no bundler was needed.
The image gains a build stage and runs `CMD ["node", "dist/server.js"]`; tsx is a dev dependency
again and not in the runtime image; `dev` and `seed` stay on tsx, `start` runs the build. The seed
in the container is `node dist/seed.js`, which vps-deploy's ro-housing stack still prints the old
way. Idle, the same container: about 160 MiB and 24 tasks under tsx, about 112 MiB and 12 tasks
built. Checks: api tsc clean, vitest 162/162; both images built once; in the new one, health,
seed, sign-in, a Refresh of the RSS feed (93 listings), the Saved routes without a page fetch,
a clean SIGTERM stop. Decision "The API runs built JavaScript" recorded.

## [2026-11-04] decision | Wicket is cloud-only; brief 18 follows

The owner dropped Wicket's backup model on the VPS (its Ollama image was
6.55 GB against 7.1 GB free on the box) and every local-model idea with it:
Wicket calls Ollama Cloud only, and a cloud failure fails the job. Brief 18's
contract text loses `result.backup`, and the research write-up says so.

## [2026-11-05] done | Brief 18: Fill the gaps through Wicket

The Saved draft has a "Fill the gaps" button when the server has `WICKET_URL` and `WICKET_TOKEN`
and the draft has an empty field (disabled on a bot-check draft). Fetch details keeps the page text
(`details/pageText.ts`, the research's input, an hour in memory); `POST /api/saved/fill` asks
Wicket with exactly `{ messages, format }` for the empty fields only, every one nullable,
partitioning held to its four values; `GET /api/saved/fill/:id` passes Wicket's long poll through
(never above 25 s) and on `done` merges the answer (`details/fill.ts`: other keys and wrong types
dropped, the extractor's `sane()` ranges, now exported); `DELETE` cancels. Only ids this server
started are answered, Wicket's 404 reads as cancelled, `queue_full` reaches the form as a 503. The
form shows "You're number N, now serving M", then "Reading the page…", fills only the fields
still empty when the answer comes, each marked "from AI" until edited, and raw_json of the Save
gets `ai: { model, values }`. Leaving the draft cancels a job still going. Without the settings the
routes aren't registered. Refresh, Fetch details and the adapters never call Wicket. Wicket's API
page matched the brief. vps-deploy's ro-housing stack now passes `WICKET_URL` (the public
`/wicket-api`) and an optional `WICKET_TOKEN` secret. Checks: api tsc (and the build config) clean,
vitest 185/185; web tsc -b clean, vitest 79/79. Not run against a live Wicket; not deployed.

## [2026-11-06] todo | Brief 20: every hop of a fetch is checked

Promoted from the todo `check-every-hop-of-a-pasted-link` at the owner's
ask, built the way newspapper closed the same gap the same day: redirects
followed by hand with the check on every hop, the connection made with
`node:http`/`node:https` and a vetting lookup (no new dependency), every
`createSession()` fetch covered, and a Chromium route filter with the
rebinding gap there written down.

## [2026-11-06] done | Brief 20: every hop of a fetch is checked

`createSession()` follows redirects by hand (at most 5, one 20 s timeout for the chain), checks
every hop's host before requesting it, and makes each request with `node:http`/`node:https` and a
lookup that refuses unless every address is public, so the socket connects only to an address
that passed; no new dependency. Cookies set by a redirect go with the next hop; gzip, deflate and
br are decoded as `fetch` did; bodies are capped at 20 MB. `isPrivateAddress` judges NAT64 and
`::/96` as the IPv4 inside and refuses 6to4. Chromium: a route filter on the context for first
requests and popups, service workers blocked, and a DevTools session that checks each redirect
hop, since Playwright's route handler never sees those (checked against real Chromium).
Rebinding and WebSockets stay open in Chromium, written in decisions.md. Checks: api tsc clean,
vitest 244/244; foxfort's search (24 listings) and one foxfort listing fetched for real. Ready
for deploy: `node cli.ts ro-housing all` from vps-deploy.

## [2026-11-10] todo | Briefs 22-24 revised for the owner's grilling and the technical calls

- 22: `house-style` is vendored (a copy with a version header in `api/` and in `web/`, `house-style:sync`), so
  the Dockerfile needs no change; width 120 decided, with the 6,674-line reformat as the one-off cost; the 361
  single-quoted imports move to double quotes and the `.ts` import suffixes stay; `!` is an error in source and
  a warning in tests; the `.claude` un-ignore stays as step 3.
- 23: the theme control is a guarded `ToggleGroup` (the choice saves on each press, Q57); the two arbitrary text
  sizes become a named scale (Q62); the root font size already sits on `body` (Q44).
- 24: the error handler passes Fastify's 4xx through and never echoes a thrown message (Q43); no decorators as a
  test seam (Q56); stream and binary routes exempt (Q53, none here); the `from "fastify"` check uses double
  quotes, since brief 22 reformats the quotes.

## [2026-11-10] done | Brief 21: `@base-ui/react` 1.5.0 to 1.9.0, pinned exactly in `web/`

One commit (`chore(deps): @base-ui/react 1.9.0`): `web/package.json` and `web/package-lock.json` only. One copy, hoisted at `node_modules/@base-ui/react` 1.9.0; ten lockfile entries changed (eight versions plus two new nested `@babel/runtime` 8.1.0), as the brief predicted. In `web/`, `npx tsc -b`, `npx vitest run` (79 tests in 12 files) and `npm run build` pass. 1.9.0 still sets `data-active` on a selected tab (`TabsTabDataAttributes.js:24`), so `Tabs.tsx`'s styling holds.

## [2026-11-11] done | Brief 22: the house style and the quality harness

house-style 1.1.0 vendored at the root (`vendor/house-style/`, `npm run house-style:sync`), its tools pinned in a root `package.json` with no workspaces. Prettier at 120, double quotes and semicolons, in one reformat commit (113 files; the bundle compare shows no difference), hidden from blame by `.git-blame-ignore-revs`. `web/` extends the house tsconfig base; `api/` writes the flags out, since the image copies only `api/`. ESLint per project, with the six typed rules: 9 source `!`, 8 misused promises, 3 unnecessary assertions, the `require` calls, 6 parameter properties and 1 unused import fixed. Temporary warnings: `n/no-process-env` (10), `react-hooks/set-state-in-effect` and `refs` (5), dependency-cruiser's `lib-without-fastify` (4), and `check-structure --warn-only` (29 errors); `check-base-ui` runs strict. `npm run check` 40 s, `check:fast` 11 s. Root `CLAUDE.md` and `.claude/rules/api.md` and `web.md`; `.claude/rules/` is tracked. Owner steps: `git config blame.ignoreRevsFile .git-blame-ignore-revs`, and `node cli.ts ro-housing deploy` from vps-deploy.

## [2026-11-11] done | Brief 23: Base UI by the conventions, and the theme switch

Five commits. `check-base-ui` strict reported 0 before and after (its rules 4, 6 and 7 are review-only; their findings, the `.knob` class and the two transitions, are fixed by hand). `Select` requires `items` and `SelectValueLabel` is deleted; `Dialog` has the Escape guard and the initial-focus order, and the Report and Edit dialogs set `disablePointerDismissal`; the z-index scale, the `text-mark` size, the `shadow-knob` tokens and `@layer base` replace the raw numbers and `.knob`. Light, Dark and System: a `RadioGroup` in the Account dialog (the skill's rule 16 wins over the brief's ToggleGroup), `light-dark()` tokens with `data-theme` on `<html>`, and a script in `index.html` for the first paint. Screenshots at 1280 and 390 px of eight screens are pixel-identical in the light theme except the Account dialog, which gained the switch (the kept inputs at 13px needed `text-base`). 124 web tests pass. Owner step: `node cli.ts ro-housing deploy` from vps-deploy.

## [2026-11-12] done | Brief 24: the server in the code structure

Seventeen commits on `main` (`d3de342` to `ab1a85b`), one per step. `config.ts` is the one reader of the environment (`env.ts` and `paths.ts` folded in; `loadSeedConfig()`, `loadEnvFile()` with a root-finding test), and `n/no-process-env` is an error. `plugins/` holds the error handler (`{ error: string }`: a schema failure is a 400 with the first issue's message, Fastify's 4xx keep their status, anything else is a fixed 500 and the message is only logged), the Host and Origin guards, and the Ward sign-in moved unchanged, all in `fastify-plugin`; `server.ts` closes with `close-with-grace`. The routes moved to `features/` (health, sources, listings, issues, refresh, saved with fill and `details/`), `details/url.ts` to `lib/url.ts`, and every route got zod schemas and a response schema through `@fastify/type-provider-zod`. check-structure went from 0 errors and 31 findings to 0 and 2 (rule 11) and is strict; dependency-cruiser has no override left. 132 replies compared before and after through the real app: 122 identical, none dropped; ten differ on purpose (a bad `PUT /api/sources/:id` body, a bad sort or order, a non-string issue body and Fastify's own 4xx now answer 400 in `{ error }`, and a 500 answers a fixed sentence). Checks: `npm run check` exit 0 (api 297 tests, web 124), the build, and the built server on a real socket (health 200, SIGTERM exit 0 in 0.03 s); `docker build` skipped (local Docker I/O error). Ready for deploy: `node cli.ts ro-housing server` from vps-deploy. Details in [the brief](briefs/done/24-the-server-in-the-code-structure.md) and [docs/decisions.md](../docs/decisions.md).


## [2026-11-13] approved | Brief 25: the redesign direction

The owner approved the redesign direction "The console, re-ruled" for ro-housing on the estate redesign board, with every question on the board standing as proposed: the island and its hard shadow in light, burnt ochre (`#a35100`) and all-mono in Source Code Pro, and the direction itself. The runner-up, "The source rail", lends the source health and the phone's price-first cards with a bottom bar. The build follows in the commits after this entry.

## [2026-11-13] done | Brief 25: the redesign, The console, re-ruled

Built after the owner's approval of the same day, in nine commits. Tokens and fonts first (Source Code Pro self-hosted, burnt ochre `#a35100`, a 12 to 20 px scale, warm paper and a warm near-black dark), then the header, the tabs (a bottom bar on a phone, still one Base UI `TabsList` with `keepMounted` panels) and the shared controls, then Listings, Saved and Sources as islands (the tabs, a head band and the table as one surface; a hard shadow in light only), then the screens the board never drew. Listings gained source health, price first, the `new` mark (first seen two days ago or less) and the stale ring; both contrast exceptions are gone. Browser checks live in the root harness (`@playwright/test` 1.63.0, `npm run test:e2e`: focus ring, reduced motion, 390 and 360 overflow, the theme switch). `npm run check` exit 0; 40 browser tests pass. Owner step: `node cli.ts ro-housing deploy` from vps-deploy. Details in [the brief](briefs/done/25-a-redesign-with-hallmark-on-the-estate-board.md) and [docs/design.md](../docs/design.md).


## [2026-11-13] done | Brief 26: abort a refresh and a Wicket poll on shutdown

Promoted from the todo "A refresh in flight holds the shutdown". A `preClose` hook (`plugins/shutdown.ts`) aborts `app.shutdownSignal`; the nine adapters' requests and Chromium pages, the refresh loop and the Fill-the-gaps poll stop, both answer 503 "The server is restarting", and the close finishes at once instead of running close-with-grace's 10 s out and exiting 1. Timeout values untouched. Fetch details is not covered. `npm run check` exit 0. Owner step: `node cli.ts ro-housing server` from vps-deploy. See [the brief](briefs/done/26-abort-a-refresh-and-a-poll-on-shutdown.md).

## [2026-11-19] done | Brief 27: linking Ward asks for the password

Ward's shared library moved from 0.7.0 to 1.1.0 in both vendored copies. Linking a Ward account now asks for the local password typed again, with a refusal shown beside the field; a new local name that looks like an existing one is refused by the library (this app has no sign-up or rename route, so only the seed meets it). Crossed entries and the start-log finding are in [the brief's outcome](briefs/done/27-linking-ward-asks-for-the-password.md). Awaits a deploy (`all`).


## [2026-11-20] maintenance | The redesign's board page copied into the repo

The estate redesign board is a private canvas, so `design/estate-redesign/` now holds a copy of this app's page on it and the build behind it: the directions, the judges' and the controller's rulings, the critique, the token hand-off, the board's notes, the owner's decisions, the proposed screens (as HTML with renders, or as the board's own artboard sources), and today's shots from before the redesign. It is the design record of brief 25, which built it; its README says what each file is. Prettier and the Docker build skip the folder.

## [2026-11-23] todo | Fence the listing page as data in the fill prompt

From the odysseus research (Wicket's corpus, `corpus/wiki/research-odysseus.md` there): "Fill the gaps" sends the fetched page as plain text with nothing marking it as someone else's material. A todo, not a brief: the schema, `mergeFill()` and the owner's Save already limit the damage, and a prompt change needs a re-score. See [the todo](todos/fence-the-listing-page-as-data-in-the-fill-prompt.md).

## [2026-11-24] done | Brief 28: system libraries for the headless shell only

Closed without a build. newspapper's brief 14 measured, on the same Playwright (1.60.0), that the
headless shell's `install-deps` list is the full Chromium's list (111 packages, 318 MB both ways),
so the 50 MB bar can't be met. The Dockerfile stays as it is. See [the brief](briefs/done/28-system-libraries-for-the-headless-shell-only.md).

## [2026-11-24] todo | Brief 29 from the infra review of 2026-11-24

Filed from the estate's infra review. The `prod` stage starts with a prefix shared byte for byte with newspapper
and gazette (pinned bookworm base, Playwright 1.60.0's headless shell and libraries), so the box keeps one copy
of about 580 MB of Chromium layers. `deps` stops downloading the full Chromium it then deletes, the base is
pinned, and the runtime gets `MALLOC_ARENA_MAX=2`. Waits for newspapper's brief 16 check; ships with
`node cli.ts ro-housing server`.

## [2026-11-24] done | Brief 29, the Chromium layers are shared on a pinned base

`prod` starts with the prefix shared with newspapper and gazette, `deps` installs without the postinstall's Chromium
download (`--ignore-scripts` plus `npm rebuild better-sqlite3`), the base is `node:24.22.1-bookworm-slim`, a
build-time launch check ties `api/`'s Playwright to the prefix's pin, and `MALLOC_ARENA_MAX=2` is set. Same size,
the layers now share on the box. Awaits `node cli.ts ro-housing server`.

## [2026-11-24] done | Brief 30, the issues feature is tracked

The unanchored `issues/` rule in `.gitignore` also hid `api/src/features/issues/`. It is now `/issues/`, and the five
untracked files are committed unchanged. A scratch clone of HEAD typechecks `api/`, so a fresh clone and a vps-deploy
rollback build. No deploy needed.

## [2026-11-24] done | Brief 31, the listing page is fenced as data in the fill prompt

"Fill the gaps" now sends the page between `<<<LISTING PAGE>>>` and `<<<END LISTING PAGE>>>`, with any marker copy in
the page removed first, and the system message says the fenced text is data. Idea only from Wicket's odysseus
research. Awaits `node cli.ts ro-housing server`; the live spot check is the owner's.

## [2026-11-25] todo | Brief 32: the colour mode is kept under ro-housing's own key

Filed from the owner's report that the colour-mode picker acts across apps. ro-housing and six other apps on the shared
domain keep the choice under the bare `theme` key; it moves to `ro-housing.theme`, carrying the old value over once.
Ships with `node cli.ts ro-housing deploy`.

## [2026-11-26] done | Brief 32, the colour mode is kept under its own key

The boot script and the store use `ro-housing.theme` and read the bare `theme` once (`LEGACY_THEME_KEY`) to carry an
old choice over, never writing or deleting it. Unit tests cover carry-over, own key winning, the bare key untouched and
unknown values; the e2e fixture seeds the new key. `npm run check` passes, and a Chromium walk on a scratch API showed
the carry-over, no flash and the toggle writing only the new key. Awaits `node cli.ts ro-housing deploy`. The board was
not updated because brief-board was not available in this session.

## [2026-11-28] todo | Briefs 33 and 34 from the grill of open questions

The owner's grill of that day settled the open-questions page. The owner chose to hide the Report button on the VPS:
brief 33 (a server switch the compose file sets, and the web app hides the button on a 404). As the controller's
calls: a fresh database starts with imobiliare.ro's search unticked (brief 34), and the shared-origin sessions stay as
built. Two entries were already answered: every redirect hop has been checked since 2026-11-06, and the container
checks needed nothing. ro-housing-31 deployed in the owner's rollout of 2026-11-28 (68ad432).

## [2026-11-28] done | Brief 34: imobiliare.ro's search starts unticked on a fresh database

`DEFAULT_ENABLED` drops `imobiliare` (403 since 2026-10-16); the feed and storia stay ticked. The seed became
`seedSources()` for a test that runs it twice. A deployed database keeps its row, so the VPS sees no change. e89f824.
[Brief](briefs/done/34-imobiliare-search-starts-unticked.md).

## [2026-11-28] done | Brief 33: the Report button is hidden on the VPS

`RO_HOUSING_DISABLE_ISSUES=1` in the compose file keeps the issue routes unregistered (404), and the web app hides the
button on that 404. The owner's answer in the 2026-11-28 grill. 89905c8. Ready for deploy: `node cli.ts ro-housing all`.
[Brief](briefs/done/33-the-report-button-is-hidden-on-the-vps.md).

## [2026-11-29] todo | Brief 35: the page sits on gray, not beige

Filed from the owner's ask of 2026-11-29: the paper and soft-rule tokens move to the estate's cool grays; text and accent stay.

Built the same day. Paper, panel and rule-soft come from the shared gray table. Panel-alt sits halfway
between paper and panel: the old offset from the paper would have put faint text on it at 4.36. The dark
rule keeps its luminance as a gray. The repo's contrast test passes (56 pairs). `docs/design.md` has the new
values. Shots are in `verify/2026-11-29-gray-not-beige/`. Ships with `node cli.ts ro-housing deploy`. See
[briefs/done/35-the-page-sits-on-gray-not-beige.md](briefs/done/35-the-page-sits-on-gray-not-beige.md).

## [2026-12-01] todo | Brief 36: Find the AI tells in ro-housing's UI text

Filed from the owner's ask of 2026-12-01 to unslop the UIs, one research brief per project with an interface. It reads the UI text against the unslop skill's patterns, presents the findings in `wiki/ui-text.md`, and puts the proposed changes in a todo for the owner's go. No code changes. See [briefs/todo/36-find-the-ai-tells-in-the-ui-text.md](briefs/done/36-find-the-ai-tells-in-the-ui-text.md).

## [2026-12-01] todo | Brief 36 widened to the look

The owner asked for the look as well as the words. The brief now also runs impeccable's detector over the UI source and reads the main screens against its product slop test; a change to an approved look is an Owner call. Its output moves to `wiki/ai-tells.md` and `todos/unslop-the-ui.md`. See [briefs/todo/36-find-the-ai-tells-in-the-ui-text.md](briefs/done/36-find-the-ai-tells-in-the-ui-text.md).

## [2026-12-01] done | Brief 36: Find the AI tells in the UI text and look

Research only. Read the UI strings in `web/src/` and the API's error sites against the unslop skill, and ran the impeccable detector over 63 files (0 hits, also with `--no-config`). Words: 39 findings (12 Change, 6 Owner, 21 Keep), mostly one thing under two names, an em dash as an empty-cell mark, and three colons as connectors. Look: 16 findings (1 Change, 0 Owner, 15 Keep). The findings are in [wiki/ai-tells.md](wiki/ai-tells.md) and the Change rows in [todos/unslop-the-ui.md](todos/unslop-the-ui.md), which waits for the owner's go. See [briefs/done/36-find-the-ai-tells-in-the-ui-text.md](briefs/done/36-find-the-ai-tells-in-the-ui-text.md).

## [2026-12-02] todo | Briefs 37 to 43: the rethink, keywords in and listings out, refreshed from the owner's computer

Filed from the owner's ask of 2026-12-02 to make ro-housing easier, drop what isn't needed, and refresh it agentically
with the personal subscription. The design record is [wiki/rethink-2026-12.md](wiki/rethink-2026-12.md): verdict B, a
read-only site over a database the owner refreshes with `npm run refresh` on their computer, driven by Claude Code from
a copied prompt. No source changes access by moving (the VPS and the laptop were answered alike on 2026-11-04), and
imobiliare.ro stays blocked from both. Briefs, in build order: 37 a token-guarded import endpoint, 38 `npm run refresh`
and `docs/refresh.md`, 39 every page of a search read so a finished run can mark listings gone, 40 the Listings tab as a
search (words, max price, rooms, source, one sort), 41 the Refresh prompt button, 42 the Report button goes, 43 the
server's Refresh, its route, the Sources tab and two dead adapters go, gated on the owner's first live refresh. Whether
the Saved tab goes is open ([wiki/open-questions.md](wiki/open-questions.md)); its three drafts (a star, Saved goes, the
scrapers leave the image) wait in the controller's run folder. The unslop todo says which of its rows each brief takes.
vps-deploy needs `RO_HOUSING_IMPORT_TOKEN` in its setup and the stack before 37 deploys.

## [2026-12-02] todo | Briefs 44 to 46: a star instead of the Saved tab, and Chromium leaves the image

The owner answered the rethink's question the same day: "Star instead (Recommended)". 44 puts a star on each listing
and a Starred filter in place of Save; 45 removes the Saved tab, Fetch details and Fill the gaps (the `saved` table is
dumped by the owner and kept, unread), which leaves one screen with no tab bar; 46 moves the adapters and the scrape
command into a third npm project, `scraper/`, so the API image drops Chromium. The controller settled the second
question: "Blocked means blocked" stands, and imobiliare.ro stays the RSS feed alone. Both are closed in
[wiki/open-questions.md](wiki/open-questions.md). Other repos: vps-deploy 53 (the import token, before 37 deploys),
vps-deploy 54 (the stack's clean-ups after 42, 45 and 46), wicket 24 (its docs stop naming ro-housing as a caller).

## [2026-12-02] done | Brief 37: Listings come in through a token-guarded import endpoint

`POST /api/import` takes one source's run per request, behind `Authorization: Bearer` with `RO_HOUSING_IMPORT_TOKEN`
(SHA-256 and `timingSafeEqual`, as brief-board does; checked in the auth plugin and again by the route). Without the
variable the route is absent; under 32 characters stops the start. The zod schema refuses a wrong shape (400), the body
limit is 5 MB, a non-http(s) URL or an empty id is skipped and counted, numbers out of range are stored empty and long
text is cut. One transaction per import: the source row, the shared `upsertListing()` (a price point only on a new
listing or a changed price), gone marks after an ok and complete run that stored at least one listing, and the run
fields. `listings` gains `gone_at` and `card_text`, backfilled from the snippet under `user_version` 2. The server's
Refresh shares the upsert. `docs/decisions.md` opens "The 2026-12-02 rethink". Ready for deploy after vps-deploy 53:
`node cli.ts ro-housing server`. See
[briefs/done/37-listings-come-in-through-an-import-endpoint.md](briefs/done/37-listings-come-in-through-an-import-endpoint.md).

## [2026-12-02] done | Brief 38: `npm run refresh` scrapes on the owner's computer and imports the listings

`npm run refresh` at the repo root runs `api/src/scrape/refresh.ts`: the sources in `api/src/scrape/sources.json`, one
after the other, each posted to `POST /api/import` right after its scrape, with `complete: false`. It reads
`RO_HOUSING_URL` and `RO_HOUSING_IMPORT_TOKEN` from the environment, else `~/.config/ro-housing/env`
(`loadRefreshConfig()` in `config.ts`), never the repo's `.env`. `--source`, `--dry-run` and `--from` as the brief has
them; exit 0, 1 (failed, empty or refused), 2 (usage or settings), 3 (no server, a refused token, a 404 or 5xx: the run
stops there). `sources.json` holds the three URLs the repo had in full: foxfort, the RSS feed, storia. `docs/refresh.md`
is the runbook: the adapters parse the pages, Claude only runs, repairs and reports. The image leaves `src/scrape` out,
so there is no deploy. The owner's steps: the settings file, the live search URLs, and the first live run, whose log
entry brief 43 waits for. See
[briefs/done/38-npm-run-refresh-scrapes-on-the-owners-computer.md](briefs/done/38-npm-run-refresh-scrapes-on-the-owners-computer.md).

## [2026-12-02] done | Brief 39: the scrapers read every page of a search, so a finished run can mark listings gone

`readSearch()` in `api/src/scrape/run.ts` pages through a search (cap 10 pages, 2 s between pages, stop when a page adds
nothing new) and sets `complete`. storia.ro (`?page=N`) and the RSS feed (`wholeFeed`) report complete runs; the other
six sites have no `pageUrl` yet, because no network calls were allowed this run, and stay incomplete. No deploy. See
[briefs/done/39-every-page-of-a-search-is-read.md](briefs/done/39-every-page-of-a-search-is-read.md).

## [2026-12-02] done | Brief 40: the Listings tab is a search

The tab opens on a search: words (accents and case ignored, over the title, location and card text), a max price, rooms
1, 2, 3 and 4+, the source and one sort. The query is the server's, gone rows are left out, and the search lives in the
address and `localStorage`. The three rulings of the approved redesign it overrides are in
[docs/decisions.md](../docs/decisions.md). `+TVA` no longer overprints the €/m² cell on Listings. Deploy:
`node cli.ts ro-housing all`. See [briefs/done/40-the-listings-tab-is-a-search.md](briefs/done/40-the-listings-tab-is-a-search.md).

## [2026-12-02] done | Brief 41: a Refresh prompt button hands Claude Code a ready prompt

Listings has a Refresh prompt button that opens a dialog with a prompt for Claude Code: the search on screen, the
results link, each source's last run and the command, never the token, with a Copy button. Web only; Refresh stays until
brief 43. Deploy: `node cli.ts ro-housing deploy`. See
[briefs/done/41-a-refresh-prompt-button.md](briefs/done/41-a-refresh-prompt-button.md).

## [2026-12-02] done | Brief 42: the Report button and the issues feature are gone

Button, API routes, the two settings, `docs/issues.md` and the ignore rule removed; reports already in `/data/issues` on
the box stay. Deploy: `node cli.ts ro-housing all`. See
[briefs/done/42-the-report-button-goes.md](briefs/done/42-the-report-button-goes.md).

## [2026-12-02] done | Brief 44: a star on each listing keeps a shortlist

Save on a listing became a star toggle and the Listings filters gained Starred (gone listings included, marked `gone`).
`listings.starred_at` is new, `PUT` and `DELETE /api/listings/:id/star` set it, the import never touches it, and nothing
was copied from `saved`. Deploy: `node cli.ts ro-housing all`. See
[briefs/done/44-a-star-on-each-listing.md](briefs/done/44-a-star-on-each-listing.md).

## [2026-12-05] done | Brief 47: the theme store comes from the vendored theme library

`web/vendor/theme/` holds theme 1.0.0; `theme.ts` is its store with `{ app: "ro-housing", carryOverBareKey: true }`,
keeping `THEMES`, and `ThemeSwitch.tsx` passes `useTheme()` and `setTheme` to its `RadioGroup`. The boot script comes
from the library's Vite plugin instead of `index.html`. Same key, same switch, light on a first visit; the e2e theme
test passed unchanged. The copy is wicket's, as the libraries repository was not reachable; the owner re-vendors to
confirm it. Not on brief-board: it was not reachable from this session. Deploy: `node cli.ts ro-housing deploy`. See
[briefs/done/47-the-theme-store-comes-from-the-vendored-theme-library.md](briefs/done/47-the-theme-store-comes-from-the-vendored-theme-library.md).

## [2026-12-05] note | The import tried on a Docker copy of the box, not a live refresh

The owner asked on 2026-12-05 for the box to be simulated in Docker and the code written, in place of brief 43's gate
(the first live `npm run refresh`). A copy of the box ran here: Caddy on one port, Wicket with a stand-in cloud, and
this app's container (the real Dockerfile minus its Chromium layers, which this session's network could not fetch).
`npm run refresh --from` a saved run imported 7 listings through Caddy with the import token; a live scrape was not
possible, as the sites do not resolve from the build session. This is not the live refresh brief 38's owner step 3
asks for: that stays an owner step, after the rollout.

## [2026-12-05] done | Brief 43: the Refresh button, its route and the Sources tab are gone

Refresh, `POST /api/refresh`, the Sources tab, `PUT /api/sources/:id` and the imobiliare.ro search and hitchmosher.ro
adapters are gone; `GET /api/sources` drops `searchUrl` and `enabled`, and the failed line reads the sources that have
run. `user_version` 3 deletes the two sources' rows and listings, with their price history; the RSS feed's rows stay.
Checked on the Docker copy (404s, the data change on real rows, before and after shots); the e2e run there found two
layout faults the brief did not cause, filed as
[todos/the-listings-overflow-with-long-values.md](todos/the-listings-overflow-with-long-values.md). Not on
brief-board: it was not reachable from this session. Deploy: `node cli.ts ro-housing all`, then a first
`npm run refresh`. See
[briefs/done/43-refresh-and-sources-leave-the-server.md](briefs/done/43-refresh-and-sources-leave-the-server.md).

## [2026-12-05] done | Brief 45: the Saved tab, Fetch details and Fill the gaps are gone

The app is one screen, Listings, with no tab bar on a desktop or a phone. The Saved page, its form, table and Fill the
gaps, `features/saved/` with its one-page reader and fixtures, the Wicket client and `WICKET_URL` and `WICKET_TOKEN` are
gone; every `/api/saved` route is a 404. `schema.sql` no longer creates `saved`, and a database that has the table keeps
it and its rows, unread. Leftovers went too (`Checkbox`, `Tabs`, the floor helpers, five icons), `react-hooks/refs` is
an error again, and the README's hero and a new Starred phone shot were taken from the demo seed. Checked on the Docker
copy of the box, owner step 1's dump included. Not on brief-board: it was not reachable from this session. Deploy:
dump the saved flats, then `node cli.ts ro-housing all`. See
[briefs/done/45-saved-and-fill-the-gaps-go.md](briefs/done/45-saved-and-fill-the-gaps-go.md).

## [2026-12-05] done | Brief 48: Unslop ro-housing's UI text

The owner approved the unslop pass on 2026-12-05, each owner call at its recommendation (all six kept). The two rows the rethink left standing are built: the sign-in gate's button says Retry, and the server's 500 text reads "The server hit an error. Try again, or check its log." with the three route tests. See [briefs/done/48-unslop-the-ui.md](briefs/done/48-unslop-the-ui.md).

## [2026-12-09] done | Brief 46: the scrapers leave the server image, and Chromium with them

The adapters, `npm run refresh` and the four libraries they use moved with `git mv` into a third npm project,
`scraper/`, with its own lockfile. Its run test still posts to the API's real import route. The API lost cheerio,
Playwright, the Chromium postinstall, the browser calls and `CHROMIUM_DISABLE_DEV_SHM`, and no longer seeds sources at
boot: an import makes each row, so the tests that used the seeded rows insert their own (approved by the controller).
The image's prod stage dropped Chromium, its launch check and both Chromium settings; it keeps `MALLOC_ARENA_MAX=2`.
`npm run check` covers the three projects and exits 0. `npm run refresh -- --from` the sample run imported into a
scratch dev API from the root. The image was not built here. Deploy: `npm ci --prefix scraper` in the checkout, then
`node cli.ts ro-housing server`, then vps-deploy 54. See
[briefs/done/46-the-scrapers-leave-the-server-image.md](briefs/done/46-the-scrapers-leave-the-server-image.md).

## [2026-12-09] done | Brief 49: long values stay inside the listings, and the container drops its Chromium-sized caps

The phone card's price row wraps, so "125.000 €" over "1.838 €/m²" no longer scrolls the page at 360. The table's Source
badge shows the source's display name (the id in its title) in a wider column and wraps instead of running into the
Rooms cell. The demo seed holds rows of those shapes, and both e2e checks were seen failing on them, then passing. The
compose file lost `mem_limit`, `memswap_limit` and `pids_limit`. Deploy: `node cli.ts ro-housing server`. See
[briefs/done/49-long-values-stay-inside-the-listings.md](briefs/done/49-long-values-stay-inside-the-listings.md).

## [2026-12-11] done | Brief 50: dependency install scripts run only when approved

05b98d7. house-style 1.7.0: `npm ci` fails on an install script `package.json` has not reviewed. `api`: approved `better-sqlite3@12.10.0`; denied `esbuild`. root: no dependency has an install script, so no `allowScripts` list. `scraper`: denied `esbuild`. `web`: no dependency has an install script, so no `allowScripts` list. The image installs with `--ignore-scripts` and rebuilds only `better-sqlite3`; its Dockerfile is unchanged. See [the brief](briefs/done/50-house-style-1-7-0-install-scripts-run-only-when-approved.md).

## [2026-12-12] todo | Brief 51 filed: the listings page's loading state

One React warning is left. [51](briefs/todo/51-the-listings-page-knows-it-is-loading-without-an-effect.md) derives the loading state, makes the rule an error again and moves the API's hand-kept compiler flags from the todo to the wiki as a standing exception.

## [2026-12-12] todo | Brief 52 filed: security updates: Chromium 160 in the scraper, Node 24.24.0 and Debian 13

The owner asked for an audit of every dependency, not only npm's, with upgrades where there is a known fault, the end of support or a fix we need. The scraper opens outside sites in a Chromium twelve major versions behind, which is the one place here where an old browser meets pages nobody in this project wrote. [Brief 52](briefs/todo/52-security-updates-chromium-160-in-the-scraper-node-24-24-0-and-debian-13.md) has the versions, the reasons and the checks. The new versions were only resolved in a copy of the lockfile; nothing was installed or changed here.

## [2026-12-12] todo | Brief 53 filed: Node 26.15.0 and npm 11.21.3

The owner asked to move every repo to Node 26, and npm with it. [Brief 53](briefs/todo/53-node-26-15-0-and-npm-11-21-3-in-the-image-and-locally.md) has the files and the versions; it comes after Brief 52. npm 11.21.3 comes with Node 26, and npm 12 waits for Node 27. In a trial run in a container, 29 web tests failed over Node's own `localStorage`; the brief has the cure. No code or version changed here.
