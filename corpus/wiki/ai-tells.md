---
summary: What an unslop pass would change in ro-housing's UI text and look, researched 2026-12-01 (brief 36, nothing changed). The words have 38 findings (11 Change, 6 Owner, 21 Keep), with no AI vocabulary, no exclamation mark and no emoji; the commonest tell is one thing under two names. The look is clean (detector 0 hits on 63 files, with and without config; 14 judged findings, 1 Change, 1 Owner, 12 Keep). The Change rows wait in the todo for the owner's go.
updated: 2026-12-01
---

# AI tells in ro-housing's text and look

Research for [brief 36](../briefs/todo/36-find-the-ai-tells-in-the-ui-text.md). Nothing outside `corpus/` changed. The 11 words
Change findings (12 lines) and the one look Change are in [the todo](../todos/unslop-the-ui.md), which waits for the owner's
go. Quoted strings are copied from the source as of 2026-12-01. The sign-in and API messages use straight apostrophes; only
two lines in `ListingsTable.tsx` use curly ones.

## Summary

| Part | Measure | Count |
|---|---|---|
| Words | UI strings read (estimate: each ternary branch and template literal once, class names and types left out) | about 250 |
| Words | Files read | 43 `.ts` and `.tsx` files in `web/src/` (18 more are tests, not read as UI) plus `web/index.html`; 12 API files read at their message sites |
| Words | Findings | 38: 11 Change, 6 Owner, 21 Keep |
| Words | Change and Owner, by pattern | 11 (one thing, two names): 8 (5 Change, 3 Owner). 13 (dashes): 2 (1 Change, 1 Owner). 14 (colon as connector): 3 (2 Change, 1 Owner). 10: 1 Owner. 19: 1 Owner. 22, 23, and 25 with 27: 1 Change each |
| Look | Files given to the detector, all of kinds it reads | 63 (43 `.tsx`, 18 `.ts`, 1 `.css`, 1 `.html`) |
| Look | Detector hits, by rule | 0 (none in any rule), with config and with `--no-config` |
| Look | Judged findings | 14: 1 Change, 1 Owner, 12 Keep |

The count is a `find` over the two paths; the 18 test files are in it, since the detector reads them.

ro-housing has little slop. The words are short, name a cause and a next step, and nothing is cheerful or padded. The
mechanical tells are an em dash used as an empty-cell mark in 18 lines, one em dash as a connector, and three colons used
as connectors. The rest is one thing worded two ways (sign-in text says "shortlist" where the tab says "Saved", a
dismiss button is "Clear", "Discard" and "Dismiss", a retry button is "Retry" and "Try again"). The look was approved on the
board and the code follows it; the only unruled part is one bordered box inside the Listings island.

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
  names (`Ward`). Then every UI file was read, and each thing the interface names was listed with its names.
- **Look.** On 2026-12-01, from the repo root:
  `node <run folder>/impeccable/scripts/detect.mjs --json web/src web/index.html`. Stderr was empty, so it did not run
  degraded. Result `[]`. Again with `--no-config --no-design-system --no-inline-ignores`: `[]`. The repo has no
  `.impeccable/config.json` and no `DESIGN.md`, so both runs loaded the same rules. The detector reads `.html`, `.css`,
  `.jsx`, `.tsx`, `.js`, `.ts`, `.vue`, `.svelte`, `.astro` and `.blade.php`; ro-housing has no other template kind, so all
  63 files were in scope. The JSON stayed in the session scratchpad. Then `styles.css`, `ui/`, the pages and the
  components were read by hand against the product slop test, and `design/estate-redesign/` (README, controller
  critique, board notes, direction, the seven twins) was read for rulings.
- **The approved words.** The board's screens are static twins in `design/estate-redesign/work/ro-housing/twins/*.html`.
  A string "drawn" below appears word for word in one of them (text, placeholder, `title` or `aria-label`).
- **Left out.** Rendered checks (contrast at real sizes, overflow, motion) need a running app.

## The words, before and after

Change findings (all in the todo, 12 lines):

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
- **One thing, two names (5, 6, 9, 10, 11).** The tab, the count and the dialog say "Saved" and "saved apartment"; the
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
| `ListingsTable.tsx:215`, `SavedTable.tsx:120`, `SavedPage.tsx:348` | The two empty states and the "Reads what it can from the page." line | Word for word on the board |
| `ListingsPage.tsx:78` | `Another Refresh is already running. Try again when it has finished.` | Drawn; test asserts it |
| `ListingsTable.tsx:199`, `App.tsx:59` | `new: first seen 2 days ago or less. ...`, `Timișoara only` | Drawn |
| `SavedPage.tsx:330`, `SourcesPage.tsx:193` | The two URL placeholders (ellipsis) | Drawn |
| `ListingsPage.tsx:195`, `SavedPage.tsx:468`, `SourcesPage.tsx:153,160` | The load and save error leads | Drawn |
| `SavedPage.tsx:249`, `SavedPage.tsx:483` | `Saved: ${...}`, the edit dialog text | `Saved:` and "Edit saved apartment" drawn; the second sentence says what the dialog does |
| `RunStatus.tsx:20`, `ListingsPage.tsx:150`, `SourcesPage.tsx:137,146` | `last run:`, `failed on its last run`, `N unsaved`, `N of M enabled` | Drawn |
| `web/src/messages.ts` (4 functions, 24 branches) | Sign-in, Ward and account messages | Each names the cause and a next step. Line 85 `That didn't work. Try again.` is only the default for an unknown code |
| `FillGaps.tsx:18` | `You're number ${job.ticket ?? "?"}, now serving ${job.nowServing ?? "?"}` | Two real numbers from the queue |
| `ListingsPage.tsx:185` | The empty-source note | The hedge ("may have changed") is honest; it says where to check |
| `SavedPage.tsx:421` | `Nothing was read from ... Fill in what you know; the link is saved with it.` | Passive where the actor doesn't matter; gives the next step |
| `api/src/features/sources/routes.ts:31`, `saved/routes.ts:166,181`, `fill-routes.ts:96,140` | `unknown source`, `not found` | Lowercase on purpose: `web/src/api.ts:116` capitalises them |
| `saved/routes.ts:105`, `details/fetchPage.ts:53` | `Could not find the site (...)`, `Could not load the page (...)` | No pattern; the API words are consistent with each other |
| `VatMarker.tsx:4`, `ApartmentForm.tsx:101`, `SavedPage.tsx:95` | `TVA` beside `VAT` | The sites' own word, glossed once; a term of art |
| `SavedTable.tsx:96,103`, `ListingsTable.tsx:74` | `Edit ${...}`, `Delete ${...}`, `Save ${...} for comparing` | Drawn aria labels |
| `LoginPage.tsx:20`, `web/index.html:11` | Page titles | Plain; `·` is a title separator |
| `theme.ts`, `ApartmentForm.tsx:34-39` | `Light`, `Dark`, `System`; `from page`, `from AI`, `edited` | Short labels, one name each |
| `ReportIssueButton.tsx:97` | `What's wrong, or what would be better?` | A direct question |
| `ListingsPage.tsx:156`, `ListingsTable.tsx:165` | `N listings`, `N rooms` counts | Plain counts (the plural slip is under Found while reading) |
| `ListingsPage.tsx:16-24` | `Sort: last seen`, `↓ desc` | Drawn (the direction sheet); the arrows are text, not emoji |
| `LoginPage.tsx:60`, `LinkWardForm.tsx:30` | `Sign in`, `Link Ward` | Proper name and an action, sentence case |

Found while reading (outside the counts, no pattern):

- `web/index.html:2` sets `lang="ro"` but every UI string is English; screen readers will read it with a Romanian voice.
- `ListingsPage.tsx:156` writes `{listings.length} listings`, so one listing reads "1 listings".
- `ListingsTable.tsx:199` says "2 days" while `web/src/lib/format.ts:55` holds the same number as `<= 2`; the text and the rule can drift apart.
- Listings show the source key (`agentie-imo-tm`) in the Source column and the result strip (`ListingsPage.tsx:177`), and the display name in the menu.

## The look, before and after

The detector had nothing to rule on, so these are the hand-read findings.

| File and line | What is there | Verdict | Rule or test point |
|---|---|---|---|
| `web/src/pages/ListingsPage.tsx:168` | After a refresh, a bordered box (`m-3 border border-rule bg-panel`) inside the bordered island | Change: make it a ruled strip (`border-b`, no inset box), as the key under the table is | Cards in cards. Not drawn on the board |
| `web/src/components/ui/Input.tsx:13` | Inputs are `h-10`, buttons and selects `h-9` (`Button.tsx:13`, `Select.tsx:20`), the twins draw 32 | Owner (below) | Mismatched form controls |
| `web/src/components/ui/Panel.tsx:14`, `styles.css:58` | Island with a 1 px rule border and a hard 3 px offset shadow | Keep: board ask 1 stood as proposed and `docs/design.md:66` records the island's hard offset. A hard offset, not a soft blur, and the detector's border-and-shadow rule did not fire | Border with shadow |
| `web/src/LoginPage.tsx:51`, `AuthGate.tsx:20`, `ui/Dialog.tsx:48` | The login card, the error card and dialogs use the island's border and shadow | Keep: not drawn, but they reuse the approved island | Invented affordance |
| `web/src/components/ui/Tabs.tsx:28` | The current tab has a 2 px accent top border | Keep: drawn as "the current tab's rule" | Side border |
| `web/src/App.tsx:22`, `LoginPage.tsx:52` | The wordmark `ro-housing` is uppercase | Keep: set in CSS, not typed | All caps |
| `web/src/styles.css:83` | `border-radius: 0 !important` on everything | Keep: the board's Radii sheet is square | Over-decoration |
| `web/src/styles.css:35` | `--font-sans: var(--font-mono)`, the whole app in Source Code Pro | Keep: `docs/design.md:44` records one family, "there is no second face" | Display font in labels |
| `web/src/styles.css:23` | Burnt ochre accent `#a35100` | Keep: not purple-blue, approved | AI palette |
| `web/src/components/ListingsTable.tsx:45` | A filled dot and the word `new` | Keep: static, drawn, no pulse | Pulsing dots |
| `web/src/components/ui/Button.tsx:27`, `Dialog.tsx:41,49` | Colour and opacity transitions, all `motion-safe` | Keep: no bounce, no spring | Bounce easing |
| `web/src/App.tsx:32` | Icon over label in the phone tab bar | Keep: drawn bottom bar | Icon tile over heading |
| `web/src/LoginPage.tsx:119` | A text button (`underline`) beside the library's `Button` | Keep: an inline dismiss inside a sentence | One control styled twice |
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
5. **Curly apostrophes:** 6 lines in 3 files (`ListingsTable.tsx:66,195` and three tests); estate-wide call, recommend keep (the approved board chose them). The rest of the app uses straight ones (20 lines), so these two are the odd ones.
6. **"Location" or "Area".** The Listings column is `Location` (`ListingsTable.tsx:252`), the Saved column and the form say "Area" (`SavedTable.tsx:193`, `ApartmentForm.tsx:139`), and the field is `area` in `SavedPage.tsx:92`. Both are drawn.
   - Keep both.
   - Use "Area" in the Listings column.
   - Recommendation: keep; the two screens hold different data (a listing's place text, a saved apartment's neighbourhood).
7. **Control heights** (look). Input 40, button and select 36, the board's twins 32.
   - Keep the code as built; the owner approved the board, and the app is the source of truth.
   - Align everything to one height. This needs a rendered check first.
   - Recommendation: keep until a render shows a problem.

## What the pass would do

- **Files.** `web/src/components/ReportIssueButton.tsx`, `web/src/LoginPage.tsx`, `web/src/pages/SavedPage.tsx`,
  `web/src/components/VatMarker.tsx`, `web/src/components/FillGaps.tsx`, `web/src/AuthGate.tsx`,
  `web/src/pages/SourcesPage.tsx`, `web/src/pages/ListingsPage.tsx` (look), and `api/src/plugins/errors.ts`.
- **Tests that move.** The four API tests that assert the 500 text (`api/src/features/listings/routes.test.ts:96`, `refresh/routes.test.ts:111`, `saved/routes.test.ts:223`, `sources/routes.test.ts:73`; `plugins/errors.test.ts` imports the constant and does not move) and `web/src/pages/SavedPage.test.tsx:484,488`. No e2e spec asserts any changed string (grep over `e2e/`).
- **Deploy.** The API text needs `node cli.ts ro-housing server` from vps-deploy; the web edits need `deploy`. Both: `all`.
  Both are the owner's steps ([status](status.md): brief 35's gray ground still awaits `deploy`).
- **Size.** Sonnet, two commits (web, then API with its four tests), `npm run check` once at the end.
