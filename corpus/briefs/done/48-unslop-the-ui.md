# Brief 48: Unslop ro-housing's UI text

**Depends on:** brief 36 (the research); briefs 40, 42, 43 and 45, which took the other rows with their screens.
**Builder:** Sonnet. Two strings, three test lines.
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Promoted 2026-12-05 from [the todo](../../todos/unslop-the-ui.md); the research is [ai-tells.md](../../wiki/ai-tells.md).

## Decisions

All settled. None of them is open.

- **The two rows still open.** The sign-in gate's button, `web/src/AuthGate.tsx`, says `Retry`, as the page's
  load-error button already does. The server's 500 text, `INTERNAL_ERROR_MESSAGE` in `api/src/plugins/errors.ts`, reads
  `The server hit an error. Try again, or check its log.`; the listings, sources and import route tests assert it.
- **The six owner calls: keep**, each at the research's recommendation: the em dash as an empty cell, "Can't reach the
  API: is it running?", "AI" and "the model", "Bugs, friction, ideas.", the two curly apostrophes in
  `ListingsTable.tsx`, and "Location" beside "Area". Calls 3, 4 and 6 and parts of 1 name screens that are gone
  (Fill the gaps, Report, Saved); keeping them changes nothing.

## Files you OWN

- `web/src/AuthGate.tsx`, `api/src/plugins/errors.ts`, `api/src/features/{listings,sources,import}/routes.test.ts`.
- Corpus: [ai-tells.md](../../wiki/ai-tells.md), [status.md](../../wiki/status.md), [log.md](../../log.md), the todo.

## Acceptance

- [ ] The gate's button says Retry; a 500 answers `{ "error": "The server hit an error. Try again, or check its log." }`.
- [ ] `npm run check` exits 0; `bash corpus/lint.sh` passes.

## Owner steps

- `node cli.ts ro-housing all` from vps-deploy: the API image carries the new 500 text, the web build the button.

## Owner decisions

- Answered 2026-12-05 (owner): "also approved the unslop thing", with the work style "Always pick recommended". All
  six owner calls are kept, as the research recommended.

## Outcome (2026-12-05)

Built as briefed. `errors.test.ts` imports the constant and needed no edit; no doc quoted the old text.

**Ticket:** none moved; the board was not reachable from this session.
**Commits:** `1907804` (API and web) and this commit (corpus).
**Checks run:** `npm run check` (exit 0: typecheck, lint, format, conventions, tests). On the Docker copy of the box,
before it was torn down: the web build served by its Caddy with the API container stopped showed the gate with
"ro-housing can't be reached. Check your connection and try again." and a Retry button at 390 px. `bash corpus/lint.sh`.
**Checks skipped:** the e2e suite (it needs the API with data; nothing it drives changed) and a 500 in a browser (the
route tests assert the body).
**Owner steps:** `node cli.ts ro-housing all` from vps-deploy.
