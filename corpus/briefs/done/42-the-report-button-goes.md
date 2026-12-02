# Brief 42: The Report button and the issues feature are gone

**Depends on:** nothing (it can run any time after 37; it is numbered here to keep the removals together).
**Builder:** Sonnet (a removal across both projects).
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Filed 2026-12-02 from the owner's ask to rethink ro-housing; design record:
[wiki/rethink-2026-12.md](../../wiki/rethink-2026-12.md), "Drop".

## Context

The owner, 2026-12-02: "Can you rethink ro-housing to make it more easy-to-use and drop unneded features."

The Report button writes one Markdown file per report into `issues/` for Claude to read
([docs/issues.md](../../../docs/issues.md)). Since brief 33 the container sets `RO_HOUSING_DISABLE_ISSUES=1`, the
routes answer 404 there and the button hides, so it works on a local run only. The owner now talks to Claude Code
directly and files work as briefs, so the button has no job left.

Where it is:

- `api/src/features/issues/` (routes, store, tests), registered in [app.ts](../../../api/src/app.ts) unless
  `issuesDisabled`; `issuesDisabled` and `issuesDir()` in [config.ts](../../../api/src/config.ts); the log line in
  [server.ts](../../../api/src/server.ts)
- [ReportIssueButton.tsx](../../../web/src/components/ReportIssueButton.tsx) and its test, rendered in
  [App.tsx](../../../web/src/App.tsx), line 23; its calls in [api.ts](../../../web/src/api.ts)
- `RO_HOUSING_DISABLE_ISSUES` and `RO_HOUSING_ISSUES_DIR` in
  [docker-compose.yml](../../../infrastructure/docker-compose.yml), `RO_HOUSING_ISSUES_DIR` in
  [Dockerfile](../../../infrastructure/Dockerfile)
- the `/issues/` rule in `.gitignore` (line 152) and the empty `issues/` folder
- mentions in docs/architecture.md, docs/getting-started.md, docs/owner-setup.md, docs/testing.md, docs/README.md,
  docs/decisions.md, [corpus/CLAUDE.md](../../CLAUDE.md) ("The issues/ folder ... stays the owner's feedback channel")
  and [routing.md](../../routing.md)

## Decisions

All settled. None of them is open.

- Everything above goes, docs/issues.md included. docs/decisions.md keeps its history and gains a line under
  "The 2026-12-02 rethink": the Report button was dropped.
- Reports already on the box in `/data/issues` stay; nothing deletes them.
- Tests that use `issuesDir` or the issue routes only as setting (the Host and Origin guard tests,
  `ward-link.test.ts`, `saved/schema.test.ts`) lose those lines and keep what they test.
- **Unslop:** the three Report rows of [todos/unslop-the-ui.md](../../todos/unslop-the-ui.md) go with the button.

## Files you OWN

- `api/src/features/issues/` (deleted), `api/src/app.ts`, `api/src/app.test.ts`, `api/src/config.ts`,
  `api/src/config.test.ts`, `api/src/server.ts`, and the tests named above
- `web/src/components/ReportIssueButton.tsx` and its test (deleted), `web/src/App.tsx`, `web/src/App.test.tsx`,
  `web/src/api.ts`
- `infrastructure/docker-compose.yml`, `infrastructure/Dockerfile`, `.gitignore`, `issues/`
- `docs/issues.md` (deleted) and the docs named above, `README.md` where it names the button
- `corpus/CLAUDE.md`, `corpus/routing.md`, `corpus/todos/unslop-the-ui.md`, `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- The listings, import, saved and sources features beyond the lines named, other repos.

## Steps

1. Remove the API side and its settings; fix the tests that only set them.
2. Remove the button and its client calls.
3. Remove the two settings from the compose file and the Dockerfile, the `.gitignore` rule and the folder.
4. Delete docs/issues.md, fix every link to it, and update the docs and corpus files named above.
5. Drop the three Report rows from the unslop todo.

## Acceptance

- [ ] `npm run check` exits 0 (knip finds nothing left over).
- [ ] `grep -rn "issues" api/src web/src infrastructure` finds no trace of the feature.
- [ ] On the dev app the header shows only the account button, and `GET /api/issues` answers 404.
- [ ] `bash corpus/lint.sh` passes.

## Owner steps

- `node cli.ts ro-housing all` from vps-deploy (the API, the compose file and the web app).
- vps-deploy's ro-housing stack still says its data folder holds "the Report button's issues/": vps-deploy brief 54
  fixes it. Old reports in `/data/issues` on the box can be read or deleted by hand.

## Owner decisions

- Asked 2026-12-02 (owner): "drop unneded features". Dropping the button is the controller's call: it has been hidden
  on the VPS since brief 33, and the owner works with Claude Code directly.

## Outcome (2026-12-02)

The Report button, the `issues` feature in the API, `RO_HOUSING_ISSUES_DIR` and `RO_HOUSING_DISABLE_ISSUES` (config,
compose file, Dockerfile, `.env.example`), the `/issues/` ignore rule, `docs/issues.md` and the three Report rows of the
unslop todo are gone. The Host and Origin guard tests now use a stand-in `/api/notes` route; the 404-after-removal test
was dropped so no trace of the name remains in `api/src`. The two `issues` hits left in `api/src` are zod's
`error.issues` in `saved/schema*.ts`, not the feature. `npm run check` exit 0 (API 373 tests, web 186). On the dev app
(scratch database, ports 3198 and 5198, both stopped) the header holds only the account button and a signed-in
`GET /api/issues` answers 404 (shot in `corpus/verify/2026-12-02-report-gone/`). Reports already on the box stay.
Deploy: `node cli.ts ro-housing all`. vps-deploy brief 54 fixes its stack's mention of `issues/`.
