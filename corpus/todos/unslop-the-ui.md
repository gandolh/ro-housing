---
title: Unslop ro-housing's UI text and look
created: 2026-12-01
status: open
---

The findings and the reasons are in [the wiki page](../wiki/ai-tells.md). This todo waits for the owner's go on it and on
its six owner calls. No brief is filed yet. Quoted strings are copied from the source as of 2026-12-01.

**2026-12-02, the rethink** ([wiki/rethink-2026-12.md](../wiki/rethink-2026-12.md)) changes or removes screens these rows
point at. Each row below keeps its place, with where it went:

- Folded into a brief: the VatMarker row into [brief 40](../briefs/done/40-the-listings-tab-is-a-search.md).
- Going with the code they point at: the three Report rows ([brief 42](../briefs/done/42-the-report-button-goes.md)),
  the Sources row and the look row (gone with [brief 43](../briefs/done/43-refresh-and-sources-leave-the-server.md),
  2026-12-05), and the test at `refresh/routes.test.ts:111` (43 deleted the refresh feature).
- Going with the Saved tab ([brief 45](../briefs/todo/45-saved-and-fill-the-gaps-go.md), the owner's answer of
  2026-12-02): the two Saved rows, the two FillGaps rows and the two `not found` rows; the sign-in `shortlist` row is
  folded into it.
- Still open here: AuthGate's `Try again` and the server's 500 message in `errors.ts`.

## The words

### Sign-in screen (the `shortlist` row folded into brief 45)

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `web/src/LoginPage.tsx:53` | `Sign in to see the listings and your shortlist.` | `Sign in to see the listings and your saved apartments.` | 11 |
| `web/src/AuthGate.tsx:26` | `Try again` (the button on the session error) | `Retry` (the load-error button on three pages already says Retry) | 11 |

### Saved (VatMarker folded into brief 40; the rest goes with brief 45)

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `web/src/pages/SavedPage.tsx:90` | `floorsTotal: "floors"` (used in "Your edits to it are lost: ...") | `floorsTotal: "top floor"` (the field's label is "Top floor", `ApartmentForm.tsx:114`) | 11 |
| `web/src/pages/SavedPage.tsx:411` | `Clear` (button on "Already saved on ...") | `Dismiss` (Ward's error already uses it, `LoginPage.tsx:120`) | 11 |
| `web/src/components/FillGaps.tsx:51` | `The model couldn't fill the gaps: ${job.error ?? "no reason given"}` | `The model couldn't fill the gaps. ${reason}`, where `reason` is `job.error` with its first letter capitalised, as `apiErrorMessage` does in `web/src/api.ts:116`, or `No reason given.` | 14 |
| `web/src/components/FillGaps.tsx:53` | `Fill the gaps was cancelled: ${job.error ?? "no reason given"}` | `Fill the gaps was cancelled. ${reason}` | 14 |
| `web/src/components/VatMarker.tsx:4` | `Before VAT (TVA): the page gives this price without it` | `Before VAT (TVA). The page gives this price without it` | 14 (done, brief 40) |

### Sources (gone with brief 43)

The one row (`modified` on a changed row of `SourcesPage.tsx`) went with the page on 2026-12-05.

### Server errors that reach the page (the two `not found` rows go with brief 45)

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `api/src/plugins/errors.ts:5` | `Something went wrong on the server.` | `The server hit an error. Try again, or check its log.` | 25, 27 |
| `api/src/features/saved/routes.ts:166` | `{ error: "not found" }` (editing a saved apartment that is gone; `SavedPage.tsx:286` shows it as it is) | `That saved apartment no longer exists.` | 27 |
| `api/src/features/saved/routes.ts:181` | `{ error: "not found" }` (deleting one that is gone; `SavedPage.tsx:297`) | `That saved apartment no longer exists.` | 27 |

Tests that move with the strings:

- `api/src/features/saved/routes.test.ts:158,168` assert `{ error: "not found" }`.
- `api/src/features/listings/routes.test.ts:96`, `api/src/features/saved/routes.test.ts:223`,
  `api/src/features/sources/routes.test.ts`: each asserts the literal 500 text.
  `api/src/plugins/errors.test.ts` imports the constant and needs no edit.
- `web/src/pages/SavedPage.test.tsx:484` (`/couldn't fill the gaps: the cloud model answered 429/`) and
  `web/src/pages/SavedPage.test.tsx:488` (`"Fill the gaps was cancelled: cleared"`).
- No unit test and no spec in `e2e/` asserts the other strings (grep over `web/src` and `e2e`).

## The look (the one row went with brief 43)

The one row, the per-source result strip drawn as a box inside the island (`ListingsPage.tsx`), went with the strip on
2026-12-05.

The detector found 0 hits. Every other look finding on the page is a Keep (the approved design shows it, or the
critique's fix is in the code), so there are no other Change rows and no look owner calls.
