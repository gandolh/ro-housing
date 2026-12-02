# Brief 41: A Refresh prompt button hands Claude Code a ready prompt

**Depends on:** 38 (`docs/refresh.md`, `npm run refresh`), 40 (the search state).
**Builder:** Sonnet (one dialog and the text it shows).
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Filed 2026-12-02 from the owner's ask to rethink ro-housing; design record:
[wiki/rethink-2026-12.md](../../wiki/rethink-2026-12.md), "The Refresh prompt button".

## Context

The owner, 2026-12-02: "Can you also make a button that gives a prompt to refresh the database? Should be somehow
agentic using personal subscription for data-polling."

Today Refresh in [ListingsPage.tsx](../../../web/src/pages/ListingsPage.tsx) runs the scrapers on the server. Brief 38
added `npm run refresh` on the owner's computer and `docs/refresh.md`, the steps Claude Code follows. Brief 40 put the
search in the address (`web/src/lib/search.ts`). `GET /api/sources` gives each source's display name and last run
(`lastRunAt`, `lastRunOk`, `lastRunCount`). The app's base path comes from `appBase()` in
[base.ts](../../../web/src/base.ts). Dialogs come from [ui/Dialog.tsx](../../../web/src/components/ui/Dialog.tsx).

## Decisions

All settled. None of them is open.

- **A copied prompt.** A page can't start a process on the owner's computer, so the button hands over text. "Refresh
  prompt" opens a dialog titled "Refresh from your computer" with one line, "Paste this into Claude Code in your
  ro-housing checkout. It runs npm run refresh and fixes a source that broke.", the prompt in a read-only textarea, and
  a Copy button (`navigator.clipboard.writeText`; if that throws, the text is selected and the line says
  "Press Ctrl+C to copy."). Rejected: a `.md` download (the same text plus a file to find) and a script around
  `claude -p` (the page can't run it either, and an unattended run would need standing permission to edit and commit).
- **The subscription** is used by pasting into Claude Code. No model key on the server or in the page.
- **The prompt**, built in the page from what it already has:

  ```
  Refresh ro-housing's listings. Work in my ro-housing checkout and follow docs/refresh.md.

  My search: words "2 camere girocului"; rooms 2, 3; max price 110000 €; source all.
  Results: <the page's origin and base path, with the search's query>
  Last refresh: 2026-12-01 21:04.
  Sources on their last run:
  - storia.ro: ok, 36 listings, 2026-12-01 21:04
  - foxfort.ro: failed, 2026-12-01 21:04
  npm run refresh reads RO_HOUSING_URL and RO_HOUSING_IMPORT_TOKEN from ~/.config/ro-housing/env.
  ```

  An empty field reads "none" or "any". The list holds the sources that have run at least once, whatever their tick
  box on Sources says (the tick boxes stop mattering once `npm run refresh` reads `api/src/scrape/sources.json`); with
  none, "Last refresh: never." and no list. The address comes from
  `window.location.origin` and `appBase()`, never a domain in the code. The token never appears: the browser doesn't
  have it.
- **Place.** In the head band, just before Refresh, as a default button with the existing `refresh` icon.
  Controller's call (owner may overrule): the label "Refresh prompt", over "Copy refresh prompt" (longer on a phone) or
  plain "Refresh" (which would read as refreshing now).
- Refresh stays until brief 43 removes it.

## Files you OWN

- `web/src/components/RefreshPrompt.tsx` (new) and its test, `web/src/lib/refreshPrompt.ts` (new: the text) and its
  test, `web/src/pages/ListingsPage.tsx` (placing the button)
- `docs/refresh.md` (a line on where the prompt comes from), `docs/design.md`, `corpus/wiki/status.md`,
  `corpus/log.md`, `corpus/verify/2026-12-02-refresh-prompt/` (new, the shots)

## Files you must NOT touch

- The API, the search query, the Saved and Sources pages, other repos.

## Steps

1. `refreshPrompt.ts`: a pure function from the search, the sources, the origin and the base to the text. Tests: the
   exact text for the sample above, the empty search, a never-run source left out, no source run yet, and that nothing
   token-like appears.
2. `RefreshPrompt.tsx`: the button and the dialog; a test that Copy calls the clipboard (mocked) and that a throwing
   clipboard selects the text and shows the Ctrl+C line.
3. Place it in the head band, on a phone too.
4. Shots of the open dialog at 1280x800 light and 390x844 dark into `corpus/verify/2026-12-02-refresh-prompt/`.
5. docs/refresh.md and docs/design.md.

## Acceptance

- [ ] `npm run check` exits 0.
- [ ] The tests in steps 1 and 2 pass.
- [ ] On the dev app: open the dialog, press Copy, paste into a text editor: the prompt carries the search on screen and
      the dev origin.
- [ ] The two shots exist.
- [ ] `bash corpus/lint.sh` passes.

## Owner steps

- `node cli.ts ro-housing deploy` from vps-deploy (web only). Then press Refresh prompt on the live app, Copy, and paste
  into Claude Code in your ro-housing checkout.

## Owner decisions

- Asked 2026-12-02 (owner): "a button that gives a prompt to refresh the database ... somehow agentic using personal
  subscription". The controller's calls: a copied prompt over a file or a `claude -p` script, the prompt's contents, and
  the label marked above.

## Outcome (2026-12-02)

Built. Refresh prompt sits before Refresh in the Listings head band and opens "Refresh from your computer": the prompt in
a read-only textarea and a Copy button (`navigator.clipboard.writeText`; a throw selects the text and shows "Press
Ctrl+C to copy."). The text comes from `web/src/lib/refreshPrompt.ts`: the applied search, the results address
(`window.location.origin`, `appBase()` and the search's query), the latest run and each source that has run. The token
never appears. `npm run check` exit 0.

Checks on the dev app (scratch database and account, ports 3198 and 5198, both stopped): the search in the address was
`girocului`, rooms 2 and 3, max 110000. Copy was checked by granting clipboard permissions to the headless browser's
context, pressing Copy and reading `navigator.clipboard.readText()` back: it equalled the textarea and carried the
search and the dev origin. That stands in for pasting into a text editor.

Deviations: on a phone the count, Refresh prompt and Refresh no longer fit one row, so the count takes a row and the two
buttons share the next (`ListingsPage.tsx`); the phone button text is `text-base`, not `text-lg`. A chosen source reads
by display name and 4 rooms as "4+". The sample's date format is local time. Shots:
[verify/2026-12-02-refresh-prompt/](../../verify/2026-12-02-refresh-prompt/) (dialog at 1280 light and 390 dark, the
head band beside them).
