# Brief 52: Security updates: Chromium 160 in the scraper, Node 24.24.0 and Debian 13

**Depends on:** Step 1 waits for my-personal-skills 70 (house-style 1.9.0); the other steps don't.

**Builder:** Sonnet: pinned versions and the checks that prove them.

**Before you start:** run `brief-board guide`.

## Context

The scraper opens outside sites in a Chromium twelve major versions behind, which is the one place here where an old browser meets pages nobody in this project wrote. This brief updates it, moves the image to a supported Node and Debian, and takes `npm audit` from 16 findings to zero.

It comes from an audit of every dependency in the estate on 2026-12-12. A package moves for one of three reasons: a known fault, the end of its support, or a fix this repo needs. A newer version alone is not a reason.

## What reaches the running app

- **The scraper:** Chromium. It runs on the owner's machine, not in the image.
- **The API:** nothing reported. Its image still runs the old Node on Debian 12, out of regular support since 2026-07-11.
- **The web app:** only its test tools.

## What changes

| Folder | `npm audit` today | After |
|---|---|---|
| root | 10 (1 critical, 9 moderate) | 0 |
| `api/` | 0 | 0 |
| `scraper/` | 4 (4 moderate) | 0 |
| `web/` | 2 (2 high) | 0 |

The After column was tested on a copy of each lockfile. On 2026-12-12 that lockfile also went through an install, the typecheck, the tests and a build in a container on Node 26.15.0; Brief 53 has the result. No lint, no image build and no run on Node 24 yet; that is this brief's job.

| Package | Now | To | Where | Why |
|---|---|---|---|---|
| `better-sqlite3` | 12.10.0 | 13.2.0 | `api/package.json` | SQLite 3.54.1, prebuilt bindings (no install script needed), a fix for a start that can hang on a DNS lookup |
| `@types/better-sqlite3` | 7.6.13 | 9.6.0 | `api/package.json` | goes with it |
| `playwright` | 1.60.0 | 1.66.0 | `scraper/package.json` | Chromium 148 to 160 |
| `happy-dom` | 20.9.0 | 21.0.4 | `web/package.json` | tests only: untrusted HTML could run code and reach files or the network |

Add to `overrides` in `scraper/package.json` (the block may not exist yet):

```json
{
  "css-what": "^8.1.0"
}
```

- `css-what`: parses the CSS selectors in the scraper, which are its own, not a page. It closes the finding, not a hole

These follow inside the ranges the lockfile already allows: `cross-spawn` 7.1.2, `css-what` 8.1.0, `minimatch` 11.0.12, `ws` 8.23.2.

| Image | Now | To | Why |
|---|---|---|---|
| Node, in `infrastructure/Dockerfile` | 24.22.1 | 24.24.0 | two security releases (2026-11-10 and 2026-12-07): faults in the HTTP parser, HTTP/2 and TLS that a request can reach |
| Debian, all three stages | 12 (`bookworm-slim`) | 13 (`trixie-slim`) | Debian 12 left regular support on 2026-07-11 |

## Decisions

All settled. None is open.

- **The compiler stays in the `deps` stage** as a fallback, though `better-sqlite3` 13 ships its binding.
- **Node 26 comes next, in Brief 53.** 24.24.0 is the safe stop on the way, and the fallback. Built in one run, the two need one image build, after Brief 53.
- **If one new version breaks something a small change can't fix, leave that one at its old version**, finish the rest, and say so in the outcome and in a todo. Nothing here is worth a rewrite.
- **Never `npm audit fix --force`.** What it offers here are downgrades.

## What to do

1. House-style first, as its own commit: `npm run house-style:sync -- house-style-v1.9.0`, then `eslint` 10.17.0 and `typescript-eslint` 8.75.0 in the `package.json` beside it. Fix what the newer lint finds without lowering a rule.
2. Set the versions and the overrides above in each folder of the first table. Then `npm install --ignore-scripts`, and `npm update --ignore-scripts css-what minimatch`, because a plain install keeps the old copies the lockfile already holds. Then `npm audit fix --ignore-scripts`.
3. Install scripts: `npm install-scripts ls`, then `npm install-scripts deny better-sqlite3`. Version 13 ships its binding, so it needs no approval; delete an old `better-sqlite3@...: true` line from `allowScripts`. Then `npm ci`, which has to pass with `strict-allow-scripts=true`.
4. In `scraper/`, run `npx playwright install chromium` after the bump, and name it in the outcome: the owner's machine needs it once.
5. The image, as its own commit: the new Node and Debian in the files named above. Then `grep -rn '24\.22\.1\|bookworm' --include='*.md' docs corpus/wiki README.md`: change the lines that say what runs today, and leave the dated ones.
6. Run `npm run check` at the root, which runs every folder's.
7. Don't build the image: the controller does that after the hand-back.

## Files you OWN

- `package.json` and `package-lock.json` in the folders above
- `vendor/house-style/`, through the sync only
- `infrastructure/Dockerfile`
- `corpus/wiki/status.md`, the pages that name a version, `corpus/log.md`

## Files you must NOT touch

- The app's source, except where a new version's types or lint force a change. Name each one in the outcome.
- The lint rules and the compiler's flags, and any `.env`

## Acceptance

- `npm audit` reports 0 in every folder of the first table, and `npm ci` passes with install scripts still blocked.
- The checks of the last step all exit 0.
- One small scrape run against each source, writing to a scratch folder, finds listings as the old version does. Keep it to a few pages per site.
- The API starts on a copy of a filled database.
- The controller's image build passes, its container answers its health check, and `node --version` in it says v24.24.0.
- The outcome names the owner step: deploy `ro-housing`.
- `bash corpus/lint.sh` is clean.
