---
title: Unslop ro-housing's UI text and look
created: 2026-12-01
status: promoted (brief 48, [48-unslop-the-ui](../briefs/done/48-unslop-the-ui.md))
---

The findings and the reasons are in [the wiki page](../wiki/ai-tells.md). This todo waits for the owner's go on it and on
its six owner calls. No brief is filed yet. Quoted strings are copied from the source as of 2026-12-01.

**2026-12-02, the rethink** ([wiki/rethink-2026-12.md](../wiki/rethink-2026-12.md)) changes or removes screens these rows
point at. Each row below keeps its place, with where it went:

- Folded into a brief: the VatMarker row into [brief 40](../briefs/done/40-the-listings-tab-is-a-search.md).
- Going with the code they point at: the three Report rows ([brief 42](../briefs/done/42-the-report-button-goes.md)),
  the Sources row and the look row (gone with [brief 43](../briefs/done/43-refresh-and-sources-leave-the-server.md),
  2026-12-05), and the test at `refresh/routes.test.ts:111` (43 deleted the refresh feature).
- Gone with the Saved tab ([brief 45](../briefs/done/45-saved-and-fill-the-gaps-go.md), 2026-12-05): the two Saved
  rows, the two FillGaps rows and the two `not found` rows. The sign-in `shortlist` row was folded into it: the line
  now reads `Sign in to see the listings.`
- Built 2026-12-05 as [brief 48](../briefs/done/48-unslop-the-ui.md): AuthGate's `Try again` and the server's 500
  message in `errors.ts`, the last two rows; the six owner calls kept.

## The words

### Sign-in screen (the `shortlist` row done with brief 45)

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `web/src/AuthGate.tsx:26` | `Try again` (the button on the session error) | `Retry` (the load-error button on three pages already says Retry) | 11 |

### Saved (gone with brief 45)

The four rows (`floorsTotal` and `Clear` in `SavedPage.tsx`, the two FillGaps notices) went with the tab on 2026-12-05.
The VatMarker row was done with brief 40.

### Sources (gone with brief 43)

The one row (`modified` on a changed row of `SourcesPage.tsx`) went with the page on 2026-12-05.

### Server errors that reach the page (the two `not found` rows went with brief 45)

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `api/src/plugins/errors.ts:5` | `Something went wrong on the server.` | `The server hit an error. Try again, or check its log.` | 25, 27 |

Tests that move with the strings:

- `api/src/features/listings/routes.test.ts`, `sources/routes.test.ts` and `import/routes.test.ts` each assert the
  literal 500 text.
  `api/src/plugins/errors.test.ts` imports the constant and needs no edit.
- No unit test and no spec in `e2e/` asserts the other strings (grep over `web/src` and `e2e`).

## The look (the one row went with brief 43)

The one row, the per-source result strip drawn as a box inside the island (`ListingsPage.tsx`), went with the strip on
2026-12-05.

The detector found 0 hits. Every other look finding on the page is a Keep (the approved design shows it, or the
critique's fix is in the code), so there are no other Change rows and no look owner calls.
