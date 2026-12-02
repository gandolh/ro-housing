# Brief 38: `npm run refresh` scrapes on the owner's computer and imports the listings

**Depends on:** 37.
**Builder:** Opus (a new command, its settings and the runbook Claude Code follows).
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Filed 2026-12-02 from the owner's ask to rethink ro-housing; design record:
[wiki/rethink-2026-12.md](../../wiki/rethink-2026-12.md). It adds a command; the server's Refresh keeps working.

## Context

The owner, 2026-12-02: "I can scrape with claude and just insert into the database too, and make it like a read-only
website if this is a better and easier approach. Can you also make a button that gives a prompt to refresh the database?
Should be somehow agentic using personal subscription for data-polling."

Today:

- The adapters run only inside `POST /api/refresh` on the server, one after the other
  ([refresh/routes.ts](../../../api/src/features/refresh/routes.ts), `refreshAll()`), over the registry in
  [adapters/index.ts](../../../api/src/adapters/index.ts). Each takes a search URL and an `AbortSignal` and returns
  `ScrapedListing[]` ([adapters/types.ts](../../../api/src/adapters/types.ts)); each card's text is in `raw.snippet`.
- The search URLs live in the `sources` table and are pasted on the Sources tab. Only the RSS feed has a URL in code
  (`defaultSearchUrl`). [docs/adapters.md](../../../docs/adapters.md) lists the URL patterns.
- Brief 37 added `POST /api/import` behind `RO_HOUSING_IMPORT_TOKEN`.
- brief-board's CLI reads its address from the environment, then `~/.config/brief-board/env`, and its token from the
  environment or that file, never from a repo's `.env`; a refused token exits 3.
- `api/` already installs Chromium locally (`postinstall`); `tsx` runs the dev scripts.

## Decisions

All settled. None of them is open.

- **Where it lives.** `api/src/scrape/` (new): `refresh.ts` (the entry), `run.ts` (the loop), `sources.json`. It uses
  the registry where it is. `api/tsconfig.build.json` leaves `src/scrape` out, so the image never holds it. Brief 46
  later moves the scrapers to a project of their own.
- **Commands.** `npm run refresh` in `api/` runs `tsx src/scrape/refresh.ts`; the root's `npm run refresh` calls it,
  passing arguments on. Flags:
  - `--source <id>`: run one source (for a rerun after a fix).
  - `--dry-run`: scrape and print each source's run as JSON lines on stdout; import nothing.
  - `--from <file>`: import a file that `--dry-run` wrote; scrape nothing.
  So `npm run -s refresh -- --dry-run > run.jsonl` and then `npm run refresh -- --from run.jsonl` split the two halves.
- **The search URLs** move to `api/src/scrape/sources.json`, `[{ "id": "storia", "url": "…" }, …]` in run order,
  committed (they are public search pages). The builder seeds it with the feed's URL and the patterns in
  docs/adapters.md and the test fixtures (storia's and foxfort's are written out there); the owner copies the live ones
  in (Owner steps). imobiliare.ro's search and hitchmosher are left out. This command ignores the Sources tab.
- **Settings.** `loadRefreshConfig(env)` in [config.ts](../../../api/src/config.ts), so the environment is read there
  (house rule 3): `RO_HOUSING_URL` from the environment, else from `~/.config/ro-housing/env`, else
  `http://127.0.0.1:3000`; `RO_HOUSING_IMPORT_TOKEN` from the environment, else from that file. Never the repo's
  `.env`: that file is the local API's, and a secret shouldn't sit in a repo folder.
- **The run.** Sources one after the other, as today. One import request right after each source. A scrape that
  throws is posted as `ok: false` with its message. `complete` is `false` for every source until brief 39. `text` is
  `raw.snippet` when it is a string. The first request waits up to 90 s (the API sleeps, and Sablier holds the first
  request up to a minute); the others 30 s. Ctrl+C aborts the scrape in progress and closes the browser.
- **Output.** One line per source, then a total:
  `storia.ro    ok      36 listings, 4 new, 1 price change, 0 gone`,
  `foxfort.ro   EMPTY   0 listings: the search URL or the page may have changed`,
  `blitz.ro     FAILED  HTTP 403`, `primum.ro    REFUSED the server refused the batch: <its message>`, then
  `5 ok, 1 empty, 1 failed.` (a refused batch counts as failed). A listing the server skipped adds `, 1 skipped` to its
  source's line.
- **Exit codes.** 0 when every source worked; 1 when one failed or came back empty; 2 for a usage or settings error;
  3 when the server can't be reached or refuses the token (brief-board's 3).
- **`docs/refresh.md`** (new) is the runbook Claude Code follows; brief 41's button points at it. It says, in this
  order:
  1. From the repo root, run `npm run refresh`.
  2. Read the summary. When every source is ok, report and stop.
  3. A source FAILED with 401, 403 or 429, a CAPTCHA or a bot-check page: report it and leave it. "Blocked means
     blocked" (docs/decisions.md): no stealth plugins, no solving, no other browser and no browser profile of the
     owner's, no retry around it.
  4. A source came back EMPTY or failed to parse: read the site's `robots.txt` first. Where a `Content-Signal` line
     says `ai-input=no` (storia.ro's did on 2026-10-28), don't read its pages into the conversation: report and stop.
     Otherwise fetch its search page once with `curl`, save a trimmed fixture (no agent names or phone numbers), write
     the failing adapter test, fix the selectors, run that test, then `npm run refresh -- --source <id>`. Commit the
     fix, the fixture and the test locally; never push.
  5. Listings come only from adapter code. A model never reads a page to produce listings.
  6. Report each source's line, the new count and the results link the prompt gave. When the search in the prompt asks
     for something a source's URL leaves out (more rooms, a higher price), say so and propose the change to
     `api/src/scrape/sources.json`; make it only when the owner says yes.
  7. One run per ask: no loop, no schedule, no higher page cap.

## Files you OWN

- `api/src/scrape/` (new), `api/src/config.ts`, `api/src/config.test.ts`
- `api/package.json` (the script), the root `package.json` (the script), `api/tsconfig.build.json`, `api/knip.config.js`
  if knip needs the new entry
- `docs/refresh.md` (new), `docs/adapters.md`, `docs/architecture.md`, `docs/getting-started.md`
- `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- `api/src/features/`, `api/src/adapters/` (brief 39 adds paging), `web/`, `.env`, anything under `~/.config`,
  other repos.

## Steps

1. `loadRefreshConfig()` with tests: the environment wins over the file, the file over the default, a missing file is
   fine, the repo's `.env` is never read (a temporary `HOME` for the file).
2. `run.ts`: the loop over `sources.json` with the registry passed in, the import call, `--source`, `--dry-run`,
   `--from`, the summary and the exit code. Tests with a fake registry and the import route of a test app
   (`buildApp` on `:memory:`): one request per source, `ok: false` on a throw, `--dry-run` posts nothing, `--from`
   scrapes nothing, a 401 exits 3, an empty source exits 1, a 400 prints REFUSED and exits 1.
3. `refresh.ts`: arguments, the signal, closing the browser.
4. `sources.json`, seeded as above. The scripts. `tsconfig.build.json` leaves `src/scrape` out.
5. `docs/refresh.md` as above; docs/adapters.md and docs/architecture.md say the adapters now run on the owner's
   computer through this command, while the server's Refresh lasts until brief 43; getting-started gains a "Refreshing"
   section with the settings file.

## Acceptance

- [ ] `npm run check` exits 0.
- [ ] The tests in steps 1 and 2 pass.
- [ ] With the dev API on a scratch database and a test token,
      `RO_HOUSING_URL=http://127.0.0.1:3000 RO_HOUSING_IMPORT_TOKEN=<the test value> npm run refresh -- --from <a fixture file>`
      imports, the rows show on the dev web app's Listings tab, and a second run reports 0 new.
- [ ] `npm run build` in `api/` leaves no `scrape/` folder in `dist/`.
- [ ] The builder never runs `npm run refresh` without `--from`: that hits the listing sites, and the first live run is
      the owner's.
- [ ] `bash corpus/lint.sh` passes.

## Owner steps

1. Once, after brief 37 is live: make `~/.config/ro-housing/env` with
   `RO_HOUSING_URL=https://<your domain>/ro-housing-api` and `RO_HOUSING_IMPORT_TOKEN=<the value in vps-deploy's
   secrets/ro-housing.env>`, then `chmod 600 ~/.config/ro-housing/env`.
2. Once: open Sources on the live app and copy each ticked source's search URL into `api/src/scrape/sources.json`, or
   paste them to Claude Code and ask it to. Leave out a source you don't want.
3. The first live run, from the ro-housing checkout: `npm run refresh`. Open the app: the listings are there, and
   Sources shows each source's run. Tell Claude it worked, so it adds to `corpus/log.md` an entry headed
   `## [<date>] note | First live refresh through npm run refresh` with the summary's last line. Brief 43 waits for
   that heading.
4. No deploy: the image leaves the command out. It ships with the next `node cli.ts ro-housing server`.

## Owner decisions

- Asked 2026-12-02 (owner): "Should be somehow agentic using personal subscription for data-polling." The controller's
  calls: the code reads pages and Claude Code drives (design record, "What scrape with Claude means here"), the settings
  file, the flags and the runbook's rules.

## Outcome

Built 2026-12-02 (bd790fc to 4e359f7), Done: no deploy, the image leaves the command out. The first live run is the
owner's (Owner steps 1 to 3); brief 43 waits for its log entry.

- **The command** (`api/src/scrape/`): `refresh.ts` (the entry: wires the registry, `sources.json`, the settings and
  stdout/stderr; SIGINT or SIGTERM aborts; `closeBrowser()` in a `finally`), `run.ts` (the flags, the loop, the summary
  and the exit code), `post.ts` (the import request, split out to keep `run.ts` under the 400-line rule) and
  `fixtures/sample-run.jsonl` (seven made-up listings from three sources, in `--dry-run`'s shape). `scrape/` imports the
  adapters and `config.ts`, never `db/` or a feature, so a run opens no database; it declares the import body and answer
  itself, and the tests against the real route keep the two in step.
- **Settings:** `loadRefreshConfig(env, read)` and `invocationDir(env)` in `config.ts`. The file is parsed with
  `util.parseEnv`, so `process.env` is left alone. An unreadable file or a non-http(s) URL or a token under 32
  characters is a `ConfigError` (exit 2). A missing token is exit 2 too, except with `--dry-run`, which never asks.
- **Beyond the brief's letter.** Exit 3 also covers a 404 (a `RO_HOUSING_URL` without `/ro-housing-api`), any 5xx, no
  answer in time and a 200 that isn't an import result; only 400 and 413 print REFUSED. The run stops at the first
  exit-3 answer, so nothing more is scraped for nothing. Ctrl+C exits 130 and posts nothing for the source in progress.
  `--help` prints the flags. `--source` also filters a `--from` file. A relative `--from` path is taken from `INIT_CWD`,
  so the brief's two-liner works from the repo root. The root script is `npm run -s refresh --prefix api --`, so the
  inner npm prints no banner into a `--dry-run`'s stdout. A failed scrape's message goes to the server whole (cut at
  1,000 characters) and its first line to the summary.
- **`sources.json`** holds foxfort, imobiliare.ro's RSS feed and storia, in today's order by id: the only search URLs
  written out in full in the repo. blitz's pattern in adapters.md is cut short, and the other agencies have none, so
  they wait for the owner's copy from the Sources tab.
- **Docs:** `docs/refresh.md` (settings, flags, output, exit codes, the runbook in the brief's seven steps, trying it
  locally). adapters.md gains "Where they run", and its storia note and Playwright section no longer suggest a stealth
  plugin or Playwright against a bot check (nor does "When a selector breaks"), which contradicted the runbook. architecture.md gains the flow and the
  folder; getting-started gains "Refreshing" and the token's row. `.env.example` names `RO_HOUSING_IMPORT_TOKEN` (the
  controller's ask from brief 37's hand-off), saying the command never reads that file. `docs/README.md`, outside this
  brief's files, doesn't list `refresh.md` yet.
- **Tests:** `config.test.ts` (7 more: default, file over default, environment over file per key, only the file under
  `HOME` read and never `ENV_FILE`, `process.env` untouched, bad values named without the token, an unreadable file) and
  `scrape/run.test.ts` (14, on `buildApp` with `:memory:` listening on a free port, with a fake registry: one request
  per source, `ok: false` on a throw, a second run 0 new and a price change, `--dry-run` posts nothing, `--from` scrapes
  nothing, the sample run imported twice, REFUSED on a 400, exit 3 on a 401, on no server and on a 404, a missing token,
  14 usage mistakes, `--help`, Ctrl+C, and the committed `sources.json` against the real registry).
- **Checks:** `npm run check` exit 0 at 4e359f7. On a dev API with a scratch database and a made-up token, the
  acceptance command imported the sample run (`3 ok, 0 empty, 0 failed.`, exit 0), the seven rows showed on the dev web
  app's Listings tab (Playwright, a scratch account), a second run reported 0 new everywhere, and a wrong token exited 3.
  `npm run build` in `api/` leaves no `dist/scrape`. No invocation that could reach a scrape was run: besides the
  `--from` imports, only `--help`, `--bogus` and `--dry-run --source nope`, which exit before any source. Not exercised:
  the 90 s and 30 s timeouts, and Ctrl+C closing a real browser (the tests cover the loop's signal path).
