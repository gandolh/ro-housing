---
summary: What an unslop pass would change in ro-housing's UI text and look, researched 2026-12-01 (brief 36, nothing changed). The words have 39 findings (12 Change, 6 Owner, 21 Keep), with no AI vocabulary, no exclamation mark and no emoji; the commonest tell is one thing under two names. The look is clean (detector 0 hits on 63 files, with and without config; 16 judged findings, 1 Change, 0 Owner, 15 Keep). The last two Change rows were built 2026-12-05 as brief 48 (the others went with briefs 40, 42, 43 and 45), the six owner calls kept.
updated: 2026-12-05
---

# AI tells in ro-housing's text and look

Research for [brief 36](../briefs/done/36-find-the-ai-tells-in-the-ui-text.md). Nothing outside `corpus/` changed. The 12 words
Change findings (14 lines) and the one look Change are in [the todo](../todos/unslop-the-ui.md). The owner approved the pass on 2026-12-05;
[brief 48](../briefs/done/48-unslop-the-ui.md) built the two rows still standing and kept all six owner calls. Quoted strings are copied from the source as of 2026-12-01. The sign-in and API messages use straight apostrophes; only
two lines in `ListingsTable.tsx` use curly ones.

## Summary

| Part | Measure | Count |
|---|---|---|
| Words | UI strings read (estimate: each ternary branch and template literal once, class names and types left out) | about 250 |
| Words | Files read | 43 `.ts` and `.tsx` files in `web/src/` (18 more are tests, not read as UI) plus `web/index.html`; 12 API files read at their message sites |
| Words | Findings | 39: 12 Change, 6 Owner, 21 Keep |
| Words | Change and Owner, by pattern | Each Owner call is counted once, under its first pattern. 11 (one thing, two names): 7 (5 Change, 2 Owner). 13 (dashes): 2 (1 Change, 1 Owner). 14 (colon as connector): 3 (2 Change, 1 Owner). 10: 1 Owner. 19: 1 Owner. 22 and 23: 1 Change each. 25 with 27: 1 Change. 27: 1 Change |
| Look | Files given to the detector, all of kinds it reads | 63 (43 `.tsx`, 18 `.ts`, 1 `.css`, 1 `.html`) |
| Look | Detector hits, by rule | 0 (none in any rule), with config and with `--no-config` |
| Look | Judged findings | 16: 1 Change, 0 Owner, 15 Keep |

The count is a `find` over the two paths; the 18 test files are in it, since the detector reads them.

ro-housing has little slop. The words are short, name a cause and a next step, and nothing is cheerful or padded. The
mechanical tells are an em dash used as an empty-cell mark in 18 lines, one em dash as a connector, and three colons used
as connectors. The rest is one thing worded two ways (sign-in text says "shortlist" where the tab says "Saved", a
dismiss button is "Clear", "Discard" and "Dismiss", a retry button is "Retry" and "Try again"). The look was approved on the
board and the code follows it, including the critic's fixes; the only unruled part is one bordered box inside the Listings island.

## What was searched

- **Words.** `web/src/` (pages, components, `messages.ts`, `api.ts`, `lib/`), `web/index.html`, and the API's error sites
  that reach the page: `api/src/plugins/errors.ts`, `shutdown.ts`, `origin-guard.ts`, `host-guard.ts`,
  `api/src/features/saved/` (`routes.ts`, `fill-routes.ts`, `schema.ts`, `details/fetchPage.ts`), `refresh/routes.ts`,
  `issues/routes.ts`, `sources/routes.ts`. Not searched: tests, comments, the corpus, seed data, listing titles and the
  Romanian words the scrapers read (data). The app has no meta description and no web manifest; its page title is
  `ro-housing` (`web/index.html:11`) and `Sign in · ro-housing` on the login page (`web/src/LoginPage.tsx:20`).
- **Greps.** `—`, `–`, `…`, `“ ” ‘ ’`, `!` inside strings, emoji ranges, the AI vocabulary (the skill's lists plus
  additionally, crucial, delve, enhance, seamless, robust, leverage, utilize, empower, elevate, unlock, journey, vibrant,
  effortless, powerful) and the UI phrases (`Oops`, `Whoops`, `Uh oh`, `Successfully`, `Something went wrong`, `Please `,
  `Welcome to`, `Get started`, `Let's`, `Click here`). Vocabulary, exclamation marks, emoji, `Oops`, `Welcome to` and the
  other cheerful calls matched nothing; `Please ` and `Something went wrong` matched once each (findings 2 and 4 below).
  `Let's` matched only inside the word "deletes" (a false hit of the pattern's wildcard). Title case found only proper
  names (`Ward`). Then every UI file was read, and each thing the interface names was listed with its names. The repo has no glossary (`corpus/wiki/` holds only `open-questions.md` and `status.md`), so names were ruled from the UI itself.
- **Look.** On 2026-12-01, from the repo root:
  `node <run folder>/impeccable/scripts/detect.mjs --json web/src web/index.html`. Stderr was empty, so it did not run
  degraded. Result `[]`. Again with `--no-config --no-design-system --no-inline-ignores`: `[]`. The repo has no
  `.impeccable/config.json` and no `DESIGN.md`, so both runs loaded the same rules. The detector reads `.html`, `.css`,
  `.jsx`, `.tsx`, `.js`, `.ts`, `.vue`, `.svelte`, `.astro` and `.blade.php`; ro-housing has no other template kind, so all
  63 files were in scope. The JSON stayed in the session scratchpad. Then `styles.css`, `ui/`, the pages and the
  components were read by hand against the product slop test, and `design/estate-redesign/` (the README, `directions/ro-housing.md`, both critiques, `judge/ro-housing/RESULT.md`, the board notes and the seven twins) was read for rulings. The critic's own detector run (`side-tab`, `gpt-thin-border-wide-shadow`, `low-contrast` on the twins) was fixed in the build: `RunStatus.tsx:7` has no stripe and `styles.css:59` has a hard popup shadow.
- **The approved words.** The board's screens are static twins in `design/estate-redesign/work/ro-housing/twins/*.html`.
  A string "drawn" below appears word for word in one of them (text, placeholder, `title` or `aria-label`).
- **Left out.** Rendered checks (contrast at real sizes, overflow, motion) need a running app.

## The words, before and after

Change findings (all in the todo, 14 lines):

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `web/src/components/ReportIssueButton.tsx:70` | `Report (${counter} — full)` | `Report (${counter}, full)` | 13 |
| `web/src/components/ReportIssueButton.tsx:42` | `Please write something first.` | `Write something first.` | 23 |
| `web/src/components/ReportIssueButton.tsx:104` | `Saved. Thanks.` | `Saved.` | 22 |
| `api/src/plugins/errors.ts:5` | `Something went wrong on the server.` (shown on the page for any 500 with a body) | `The server hit an error. Try again, or check its log.` | 25, 27 |
| `web/src/LoginPage.tsx:53` | `Sign in to see the listings and your shortlist.` | `Sign in to see the listings and your saved apartments.` | 11 |
| `web/src/pages/SavedPage.tsx:90` | `floorsTotal: "floors"` (shows in "Your edits to it are lost: ...") | `floorsTotal: "top floor"` | 11 |
| `web/src/components/VatMarker.tsx:4` | `Before VAT (TVA): the page gives this price without it` | `Before VAT (TVA). The page gives this price without it` | 14 |
| `web/src/components/FillGaps.tsx:51,53` | `The model couldn't fill the gaps: ${job.error ?? "no reason given"}` | `The model couldn't fill the gaps. ${reason}` | 14 |
| `api/src/features/saved/routes.ts:166,181` | `not found` (an edit or delete of a saved apartment that is gone; shown raw by `SavedPage.tsx:105`) | `That saved apartment no longer exists.` | 27 |
| `web/src/pages/SavedPage.tsx:411` | `Clear` (button on "Already saved on ...") | `Dismiss` | 11 |
| `web/src/AuthGate.tsx:26` | `Try again` (button) | `Retry` | 11 |
| `web/src/pages/SourcesPage.tsx:200` | `modified` (row tag) | `unsaved` | 11 |

Why each one:

- **Dash as a connector (1).** The board drew `Report (0/10)` but never the full state.
- **Padding and thanks (2, 3).** "Please" adds nothing to an instruction. "Saved. Thanks." thanks the user for a file
  the app wrote; "Saved." is the whole fact.
- **A 500 with no cause or step (4).** The only text a person sees for any unhandled server error. `web/src/api.ts:116`
  capitalises it and the pages show it after the action ("Couldn't load the listings. ..."). The proposal adds the next
  step and where the cause is (the server log, which the error handler writes at `api/src/plugins/errors.ts:30`).
- **No subject (9).** A lowercase `not found` tells the person nothing. `SavedPage.tsx:286,297` show `err.message` as it is, so it reaches the screen uncapitalised.
- **One thing, two names (5, 6, 10, 11, 12).** The tab, the count and the dialog say "Saved" and "saved apartment"; the
  login text says "shortlist". The form field is "Top floor" (`ApartmentForm.tsx:114`) and the edit warning calls it
  "floors". "Dismiss" already closes the Ward error (`LoginPage.tsx:120`), "Discard" closes a draft
  (`SavedPage.tsx:454`), and "Clear" closes the already-saved notice with the same `discard` function. The
  load-error button is "Retry" on three pages (drawn) and "Try again" on the session error. The Sources head says
  "N unsaved" (drawn) while each changed row says "modified".
- **A colon between a cause and its reason (7, 8).** `ListingsPage.tsx:79` writes `Refresh failed. ${apiErrorMessage(err)}`
  with a period; Fill the gaps uses a colon. `reason` is `job.error` capitalised the way `apiErrorMessage` does, or
  `No reason given.`. The same edit applies to the cancelled line (`FillGaps.tsx:53`).

Keep findings (21, each with its reason):

| Where | Text | Reason |
|---|---|---|
| `ListingsTable.tsx:215`, `SavedTable.tsx:120`, `SavedPage.tsx:348` | The two empty states and "Reads what it can from the page." | Word for word on the board |
| `ListingsPage.tsx:78` | `Another Refresh is already running. Try again when it has finished.` | Drawn; `ListingsPage.test.tsx:139` asserts it |
| `ListingsTable.tsx:199` | `new: first seen 2 days ago or less. A row can be both new and dimmed.` | Drawn |
| `App.tsx:59` | `Timi&#537;oara only` in the code, "Timișoara only" on screen | Drawn |
| `SavedPage.tsx:330`, `SourcesPage.tsx:193` | The two URL placeholders (ellipsis) | Drawn |
| `ListingsPage.tsx:195`, `SavedPage.tsx:468`, `SourcesPage.tsx:153` | `Couldn't load the listings`, `Couldn't load the saved apartments`, `Not saved` | Drawn. `SourcesPage.tsx:160` (`Couldn't load the sources`) shares the form |
| `SavedPage.tsx:249`, `SavedPage.tsx:483` | `Saved: ${row.title ?? row.url}`; the edit dialog text | `Saved:` and "Edit saved apartment" drawn; the second sentence says what the dialog does |
| `RunStatus.tsx:20`, `ListingsPage.tsx:150`, `SourcesPage.tsx:137,146` | `last run: {fmtWhen(source.lastRunAt)}`, `failed on its last run`, `{dirtyIds.length} unsaved`, `{enabledCount} of {sources.length} enabled` | Drawn |
| `web/src/messages.ts` (4 functions, 25 branches) | Sign-in, Ward and account messages | Each names the cause and a next step. Line 85 `That didn't work. Try again.` is only the default for an unknown code |
| `FillGaps.tsx:18` | `You're number ${job.ticket ?? "?"}, now serving ${job.nowServing ?? "?"}` | Two real numbers from the queue |
| `ListingsPage.tsx:185` | The empty-source note | The hedge ("may have changed") is honest; it says where to check |
| `SavedPage.tsx:421` | `Nothing was read from {stage.result.site}. Fill in what you know;` | Passive where the actor doesn't matter; gives the next step |
| `api/src/features/sources/routes.ts:31`, `fill-routes.ts:96,140` | `unknown source`, `not found` | Shown through `apiErrorMessage`, which capitalises (`web/src/api.ts:116`) |
| `saved/routes.ts:105`, `details/fetchPage.ts:53` | `Could not find the site (${msg}).`, `Could not load the page (${msg}).` | No pattern; the API's own words agree with each other |
| `VatMarker.tsx:4`, `ApartmentForm.tsx:101`, `SavedPage.tsx:95` | `TVA` beside `VAT` | The sites' own word, glossed once; a term of art |
| `SavedTable.tsx:96,103`, `ListingsTable.tsx:74` | `Edit ${s.title ?? s.url}`, `Delete ${s.title ?? s.url}`, `Save ${title(listing)} for comparing` | Short aria labels, drawn |
| `LoginPage.tsx:20`, `web/index.html:11` | `Sign in · ro-housing`, `ro-housing` | Plain; `·` is a title separator |
| `ApartmentForm.tsx:34-39` | `from AI`, `edited`, `from page` | Short labels (the AI naming is owner call 3) |
| `ReportIssueButton.tsx:97` | `What's wrong, or what would be better?` | A direct question |
| `ListingsPage.tsx:156`, `ListingsTable.tsx:165` | `{listings.length} listings`, `rooms`/`room` | Plain counts (the plural slip is under Found while reading) |
| `ListingsPage.tsx:16,23` | `Sort: last seen`, `↓ desc` | Both drawn in the listings twins; the other three sort labels share the form |
| `LoginPage.tsx:60`, `LinkWardForm.tsx:30` | `Sign in`, `Link Ward` | An action and a proper name, sentence case |

Found while reading (outside the counts, no pattern):

- `web/index.html:2` sets `lang="ro"` but every UI string is English; screen readers will read it with a Romanian voice.
- `ListingsPage.tsx:156` writes `{listings.length} listings`, so one listing reads "1 listings".
- `ListingsTable.tsx:199` says "2 days" while `web/src/lib/format.ts:55` holds the same number as `<= 2`; the text and the rule can drift apart.
- Listings show the source key (`agentie-imo-tm`) in the Source column and the result strip (`ListingsPage.tsx:177`), and the display name in the menu.
- `SavedPage.tsx:105` (`message()`) shows `err.message` as it is, so a network failure reads as the browser's own text (the test throws `TypeError("Failed to fetch")`, `SavedPage.test.tsx:334`) where the other pages say "Can't reach the API: is it running?". `ReportIssueButton.tsx:58` does the same.
- `api/src/features/issues/routes.ts:22` sends `max 10 open issues; resolve some before adding more`, shown raw and lowercase, with the 10 typed in beside `MAX_ISSUES = 10` (`store.ts:4`); `issues/routes.test.ts:62` asserts it. Use `${MAX_ISSUES}` if it is ever reworded.

## The look, before and after

The detector had nothing to rule on, so these are the hand-read findings.

| File and line | What is there | Verdict | Rule or test point |
|---|---|---|---|
| `web/src/pages/ListingsPage.tsx:168` | After a refresh, a bordered box (`m-3 border border-rule bg-panel`) inside the bordered island | Change: make it a ruled strip (`border-b`, no inset box), as the key under the table is | Cards in cards. The direction left the result strip out of the shot on purpose (`directions/ro-housing.md:57`), so no ruling covers it |
| `web/src/components/ui/Panel.tsx:14`, `styles.css:58` | Island with a 1 px rule border and a hard 3 px offset shadow | Keep: board ask 1 stood as proposed and `docs/design.md:66` records the island's hard offset. No blur, and the detector's border-and-shadow rule did not fire | Border with shadow |
| `web/src/styles.css:59`, `ui/Dialog.tsx:48`, `ui/Select.tsx:47` | Popups use `--shadow-popup: 3px 3px 0` in both themes | Keep: the critique's `gpt-thin-border-wide-shadow` hit was fixed this way | Border with shadow |
| `web/src/LoginPage.tsx:51`, `AuthGate.tsx:20` | The login card and the error card use the island's border and shadow | Keep: not drawn, but they reuse the approved island | Invented affordance |
| `web/src/components/RunStatus.tsx:7` | A failed source is a square `failed` chip with a 1 px `bad` border | Keep: the critique's `side-tab` hit (issue 7) was fixed this way; no stripe remains | Side border |
| `web/src/components/ui/Tabs.tsx:28` | The current tab has a 2 px accent top border | Keep: drawn as "the current tab's rule" | Side border |
| `web/src/App.tsx:22`, `LoginPage.tsx:52` | The wordmark `ro-housing` is uppercase | Keep: set in CSS, drawn (`.mark` in the twins) | All caps |
| `web/src/styles.css:83` | `border-radius: 0 !important` on everything | Keep: the board's Radii sheet is square | Over-decoration |
| `web/src/styles.css:35` | `--font-sans: var(--font-mono)`, the whole app in Source Code Pro | Keep: `docs/design.md:44` records one family, "there is no second face" | Display font in labels |
| `web/src/styles.css:23` | Burnt ochre accent `#a35100` | Keep: not purple-blue, approved | AI palette |
| `web/src/components/ListingsTable.tsx:45` | A filled dot and the word `new` | Keep: static, drawn, no pulse | Pulsing dots |
| `web/src/components/ui/Button.tsx:27`, `Dialog.tsx:41,49` | Colour and opacity transitions, all `motion-safe` | Keep: no bounce, no spring | Bounce easing |
| `web/src/App.tsx:32` | Icon over label in the phone tab bar | Keep: drawn bottom bar | Icon tile over heading |
| `web/src/LoginPage.tsx:119` | A text button (`underline`) beside the library's `Button` | Keep: an inline dismiss inside a sentence | One control styled twice |
| `web/src/components/ui/Input.tsx:13` | Inputs are `h-10`, selects and the default button `h-9` (`Select.tsx:20`, `Button.tsx:13`), ghost buttons `h-8` | Keep: the twins draw the same split (`.fld` 40, `.sel` 36, `.btn-sec` 36, `.btn-line` 32) and `docs/design.md:58` records it | Mismatched controls |
| `web/src/components/Icon.tsx` | All icons are custom SVG paths | Keep: no emoji anywhere (grep) | Emoji as icons |

Searched and not found: gradient text, glows or halos, purple-to-blue palette, eyebrow chips, numbered section labels,
bounce or pulse easing, all-caps body text, a tinted side stripe on a card, decorative illustration.

## Owner calls

1. **Em dash as an empty-cell mark.** `—` stands for a missing value in 18 lines: `lib/format.ts:2,7,18,28,29`,
   `ListingsTable.tsx:114,124,165`, `SavedTable.tsx:147,150,222,224,225`, `ApartmentForm.tsx:15,79,110`,
   `PriceHistory.tsx:14` and `ReportIssueButton.tsx:69` (`—/—`). The board never drew an empty cell. Pattern 13 bans the em dash.
   - Keep the dash: the Rooms column is 48 px wide (`ListingsTable.tsx:205`, `COLS`), so a word does not fit, and a lone dash is the usual blank in a table. Tests move if changed (`format.test.ts:10,11,25`, `ReportIssueButton.test.tsx:34`).
   - Leave the cell empty, or write "n/a" where it fits.
   - Recommendation: keep. It is data, not prose, and the column width rules out a word.
2. **"Can't reach the API: is it running?"** (`web/src/api.ts:107`). A colon as a connector, and a second wording of
   `messages.ts:3` ("ro-housing can't be reached. Check your connection and try again."). Drawn word for word, three times.
   - Keep: the board drew it and three tests assert it (`ListingsPage.test.tsx:230`, `SavedPage.test.tsx:342`, `SourcesPage.test.tsx:37`).
   - Use the sign-in wording everywhere.
   - Recommendation: keep. "Is it running?" helps the one person who runs the API.
3. **"AI" or "the model".** The filler is "AI" in `FillGaps.tsx:46` and `ApartmentForm.tsx:34` (`from AI`), "the model" in
   `FillGaps.tsx:48,51`, and "a model" in the button's title (`FillGaps.tsx:116`).
   - Call it "AI" in the notices ("AI found nothing more on the page.").
   - Keep both: "AI" for the marker, "the model" for the actor.
   - Recommendation: keep. The marker is a label and the notices name an actor.
4. **"Bugs, friction, ideas."** (`ReportIssueButton.tsx:89`): a list of three, then the process.
   - Keep: it says what to write and the next sentence says what happens.
   - "Describe a bug or an idea." with the process sentence unchanged.
   - Recommendation: keep. "Friction" is the owner's word for what the form is for.
5. **Curly apostrophes:** 2 UI lines in 1 file (`ListingsTable.tsx:66,195`), plus 4 test lines in 2 files (`SourcesPage.test.tsx:80`, `ListingsPage.test.tsx:81,95,104`; only line 104 asserts). Estate-wide call, recommend keep (the approved board chose them). The rest of the app uses straight ones (20 lines), so these two are the odd ones.
6. **"Location" or "Area".** The Listings column is `Location` (`ListingsTable.tsx:252`), the Saved column and the form say "Area" (`SavedTable.tsx:193`, `ApartmentForm.tsx:139`), and the field is `area` in `SavedPage.tsx:92`. Both are drawn.
   - Keep both.
   - Use "Area" in the Listings column.
   - Recommendation: keep; the two screens hold different data (a listing's place text, a saved apartment's neighbourhood).

## What the pass would do

- **Files.** `web/src/components/ReportIssueButton.tsx`, `web/src/LoginPage.tsx`, `web/src/pages/SavedPage.tsx`,
  `web/src/components/VatMarker.tsx`, `web/src/components/FillGaps.tsx`, `web/src/AuthGate.tsx`,
  `web/src/pages/SourcesPage.tsx`, `web/src/pages/ListingsPage.tsx` (look), and `api/src/plugins/errors.ts`, `api/src/features/saved/routes.ts`.
- **Tests that move.** The four API tests that assert the 500 text (`api/src/features/listings/routes.test.ts:96`, `refresh/routes.test.ts:111`, `saved/routes.test.ts:223`, `sources/routes.test.ts:73`; `plugins/errors.test.ts` imports the constant and does not move), the two that assert `not found` (`api/src/features/saved/routes.test.ts:158,168`), and `web/src/pages/SavedPage.test.tsx:484,488`. No e2e spec asserts any changed string (grep over `e2e/`).
- **Deploy.** The API text needs `node cli.ts ro-housing server` from vps-deploy; the web edits need `deploy`. Both: `all`.
  Both are the owner's steps; [status](status.md) lists what already awaits a deploy.
- **Size.** Sonnet, two commits (web, then API with its six tests), `npm run check` once at the end.
