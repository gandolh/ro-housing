# Index

The front door to ro-housing's work tracker. Rules: [CLAUDE.md](CLAUDE.md). Where the work
stands: [wiki/status.md](wiki/status.md). History: [log.md](log.md). Project knowledge lives in
[docs/](../docs/README.md).

- [briefs/todo/](briefs/todo/): open work specs
- [briefs/done/](briefs/done/) and [briefs/superseded/](briefs/superseded/): closed specs, kept with their numbers
- [routing.md](routing.md): which skill handles which request, and which file answers which question
- [todos/](todos/): captured ideas before they become briefs

## Wiki

<!-- catalog:start -->
- [ai-tells](wiki/ai-tells.md): What an unslop pass would change in ro-housing's UI text and look, researched 2026-12-01 (brief 36, nothing changed). The words have 39 findings (12 Change, 6 Owner, 21 Keep), with no AI vocabulary, no exclamation mark and no emoji; the commonest tell is one thing under two names. The look is clean (detector 0 hits on 63 files, with and without config; 16 judged findings, 1 Change, 0 Owner, 15 Keep). The last two Change rows were built 2026-12-05 as brief 48 (the others went with briefs 40, 42, 43 and 45), the six owner calls kept.
- [open-questions](wiki/open-questions.md): Nothing open. The rethink's two questions were settled on 2026-12-02, the Saved tab goes with a star on each listing in its place (the owner, briefs 44 to 46), and Blocked means blocked stands (the controller). The calls the 2026-11-04 build run made were all settled on 2026-11-28, the Report button hidden on the VPS (brief 33), imobiliare.ro's search unticked (brief 34), and the shared-origin sessions, the scrape endpoint's hops and the container checks closed.
- [rethink-2026-12](wiki/rethink-2026-12.md): The 2026-12-02 rethink. One flow, type what you want and see the listings on offer. Verdict B, a website that reads a database the owner refreshes from their own computer, where `npm run refresh` runs the scrapers and imports through a token-guarded endpoint and Claude Code (the owner's subscription) drives it from a copied prompt. Dropped, the Sources tab, the server's Refresh, the Report button, imobiliare.ro's search and hitchmosher, and (the owner's answer of 2026-12-02) the Saved tab with Fill the gaps, replaced by a star on each listing, so Chromium leaves the image. Briefs 37 to 46, vps-deploy 53 and 54, wicket 24.
- [status](wiki/status.md): Where ro-housing's work stands on 2026-11-04, per area. The 2026-10-20 sweep's fixes built 2026-10-27 and the Host check 2026-10-28; on 2026-11-04 the Firecrawl research closed (01) and briefs 13 to 17 and 19 were built (hitchmosher note, extractor rules, empty-Refresh warning, imobiliare's RSS feed, ready for the VPS with sign-in and a container, the container running built JavaScript). The owner deployed it on 2026-11-05 and linked Ward. 18, Fill the gaps through Wicket, built 2026-11-05, not deployed: it needs ro-housing's Wicket token in vps-deploy's secrets. 20, every hop of a fetch checked and Chromium kept off local addresses, built 2026-11-06, not deployed. 25, the redesign "The console, re-ruled", built 2026-11-13, awaits a deploy (`deploy`). 26, a refresh and a Wicket poll aborted on shutdown, built 2026-11-13, awaits a deploy (`server`).
<!-- catalog:end -->
