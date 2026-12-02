---
summary: Nothing open. The rethink's two questions were settled on 2026-12-02, the Saved tab goes with a star on each listing in its place (the owner, briefs 44 to 46), and Blocked means blocked stands (the controller). The calls the 2026-11-04 build run made were all settled on 2026-11-28, the Report button hidden on the VPS (brief 33), imobiliare.ro's search unticked (brief 34), and the shared-origin sessions, the scrape endpoint's hops and the container checks closed.
updated: 2026-12-02
---

# Open questions

## Closed 2026-12-02 (the rethink)

- **Does the Saved tab go?** Yes. The owner: "Star instead (Recommended)". A star on each listing keeps the shortlist
  (brief 44), Saved and Fill the gaps go after the `saved` table is dumped and kept unread (45), and Chromium leaves the
  server image (46). See [rethink-2026-12.md](rethink-2026-12.md).
- **Does "scrape with claude" reopen "Blocked means blocked"?** No (the controller): getting past a bot check is not
  something this app does. imobiliare.ro stays the RSS feed alone, with no prices.

Each came up while building briefs 13 to 17 and 19 on 2026-11-04. The run took the conservative option
and went on; nothing here blocks anything.

## Closed 2026-11-28

- **Sessions that write, on a shared origin:** kept as built (controller's call). A CSRF token would not stop a
  script on the same origin, which can read the token as well; only a host of its own would, and the estate's other
  apps accept the shared origin.
- **The scrape endpoint on a server:** already built on 2026-11-06. Every fetch follows redirects by hand and checks
  each hop at connect time, and Chromium refuses local addresses ([docs/decisions.md](../../docs/decisions.md),
  "Every hop of a fetch is checked").
- **What the built container was not asked to do:** nothing to decide; the first deploys showed no gap.
- **imobiliare.ro's search on a fresh database:** starts unticked since brief 34 (2026-11-28).
- **The Report button on the VPS:** hidden there since brief 33 (2026-11-28); reports work on a local run.
