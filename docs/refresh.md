# Refreshing the listings

`npm run refresh` runs the scrapers on the owner's computer and posts what each source found to the app's import
route, `POST /api/import`. Run it from the repo root, after `npm ci --prefix scraper` once (it downloads Chromium). The
adapters in `scraper/src/adapters/` read each page with fixed
rules and turn it into listings. Claude Code only runs the command, repairs an adapter that broke, and reports. **A
model never reads a page to make listings.** In the 2026-11-04 research a model invented a flat on a CAPTCHA page, and
storia.ro's `robots.txt` says `Content-Signal: search=yes, ai-input=no`. The design record is
[corpus/wiki/rethink-2026-12.md](../corpus/wiki/rethink-2026-12.md).

When the owner asks Claude Code to refresh the listings, it follows [The runbook](#the-runbook) below. The app's
Refresh prompt button on Listings builds that ask: a dialog with a Copy button holds a prompt the page writes from the
search on screen, each source's last run, the page's own address and the command. It never holds the import token, which
the browser doesn't have; `npm run refresh` reads it from the settings file. The text is made in
`web/src/lib/refreshPrompt.ts`.

## Settings

The command reads two settings, each from the environment first, then from `~/.config/ro-housing/env`:

| Variable | Without it | What it is |
|---|---|---|
| `RO_HOUSING_URL` | `http://127.0.0.1:3000`, the local API | The API's address. On the VPS it is the app's origin followed by `/ro-housing-api` |
| `RO_HOUSING_IMPORT_TOKEN` | The command stops with exit 2, unless `--dry-run` | The import route's bearer, the value in vps-deploy's `secrets/ro-housing.env`. A secret |

The settings file uses the `.env` format:

```bash
RO_HOUSING_URL=https://example.com/ro-housing-api
RO_HOUSING_IMPORT_TOKEN=<the value in vps-deploy's secrets/ro-housing.env>
```

Keep it private with `chmod 600 ~/.config/ro-housing/env`. The command never reads the repo's `.env`. That file holds the
local API's settings, and a secret for the live server shouldn't sit in a repo folder.

## The command

```bash
npm run refresh                                # every source in scraper/src/scrape/sources.json, imported as it goes
npm run refresh -- --source storia             # one source, for a rerun after a fix
npm run -s refresh -- --dry-run > run.jsonl    # scrape and save each source's run; import nothing
npm run refresh -- --from run.jsonl            # import a saved run; scrape nothing
```

The sources run one after the other, and each is imported right after its scrape, so a failure on a later source keeps
the earlier ones. A scrape that throws is still sent, as a failed run, so the app shows when it last failed. Ctrl+C
stops the scrape in progress, closes the browser and imports nothing for that source.

It prints one line per source, then the total:

```
storia.ro    ok      36 listings, 4 new, 1 price change, 0 gone
foxfort.ro   EMPTY   0 listings: the search URL or the page may have changed
blitz.ro     FAILED  HTTP 403 for https://…
primum.ro    REFUSED the server refused the batch: <its message>
5 ok, 1 empty, 1 failed.
```

A listing the server skipped adds `, 1 skipped` to its source's line. A refused batch counts as failed. With
`--dry-run`, stdout holds only the JSON lines and the summary goes to stderr.

| Exit | When |
|---|---|
| 0 | Every source worked |
| 1 | A source failed, came back empty, or the server refused its batch |
| 2 | A usage mistake, a bad `sources.json` or `--from` file, or a missing or short token |
| 3 | The server can't be reached, doesn't answer in time, refuses the token, or answers something other than the import route. The run stops there: nothing after that source is scraped |
| 130 | Stopped with Ctrl+C |

The first request waits up to 90 seconds, since the API sleeps when idle and wakes on the first request. The others
wait 30.

## The search URLs

`scraper/src/scrape/sources.json` lists the sources in run order, each with its adapter's id and a search-results URL:

```json
[{ "id": "storia", "url": "https://www.storia.ro/ro/rezultate/vanzare/apartament/timis/timisoara" }]
```

They are public search pages, so the file is committed. An id must be in the registry (`scraper/src/adapters/index.ts`),
and each id appears once. imobiliare.ro comes in through its RSS feed only: its search adapter and hitchmosher's were
removed by brief 43 (the first showed a bot check, the second had a stale URL).

## The runbook

Claude Code follows these steps when the owner pastes the Refresh prompt into a session in the ro-housing checkout.

1. From the repo root, run `npm run refresh`.
2. Read the summary. When every source is ok, report and stop.
3. A source FAILED with 401, 403 or 429, a CAPTCHA or a bot-check page: report it and leave it. Blocked means blocked
   ([decisions.md](decisions.md), "Blocked means blocked"). No stealth plugins, no solving, no other browser, no browser
   profile of the owner's, and no retry around it.
4. A source came back EMPTY or failed to parse: read the site's `robots.txt` first. Where a `Content-Signal` line says
   `ai-input=no` (storia.ro's did on 2026-10-28), don't read its pages into the conversation: report and stop.
   Otherwise fetch its search page once with `curl`, save a trimmed fixture with no agent names or phone numbers, write
   the failing adapter test, fix the selectors, run that test, then `npm run refresh -- --source <id>`. Commit the fix,
   the fixture and the test locally. Never push. [adapters.md](adapters.md) has the notes per site.
5. Listings come only from adapter code. A model never reads a page to produce listings, and never writes a listing
   into a `--from` file by hand.
6. Report each source's line, the new count and the results link the prompt gave. When the search in the prompt asks
   for something a source's URL leaves out, such as more rooms or a higher price, say so and propose the change to
   `scraper/src/scrape/sources.json`. Make it only when the owner says yes.
7. One run per ask: no loop, no schedule, no higher page cap.

When the command exits 3, the settings or the server are the problem, not a site. Report the message it printed. A 401
means the token in `~/.config/ro-housing/env` doesn't match the server's; never print the token.

## Trying it locally

The import route exists only when the API has `RO_HOUSING_IMPORT_TOKEN` set. Start the local API with a made-up value
of 32 characters or more, then import a saved run into it:

```bash
cd api && RO_HOUSING_IMPORT_TOKEN=<a made-up value> npm run dev
# in another terminal, from the repo root
RO_HOUSING_URL=http://127.0.0.1:3000 RO_HOUSING_IMPORT_TOKEN=<the same value> \
  npm run refresh -- --from scraper/src/scrape/fixtures/sample-run.jsonl
```

`sample-run.jsonl` holds made-up listings from three sources, in the shape `--dry-run` writes. A second run reports
0 new. Point `RO_HOUSING_DB` at a scratch file to keep them out of your local database.
