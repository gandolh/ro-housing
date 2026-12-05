# Brief 47: The theme store comes from the vendored theme library

**Depends on:** my-personal-skills task 59 (the `theme` library in the `libraries` repository, and Wicket's switch to
it).
**Builder:** Sonnet.
**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

Filed 2026-12-04 by my-personal-skills task 59.

## Context

The Light / Dark / System store and its boot script were copied into 16 web apps from the base-ui skill's theme
reference. The `libraries` repository now holds them as one library, `theme` 1.0.0 (its README there is the
contract): `createThemeStore(options)` with `getTheme`, `setTheme`, `subscribe`, `useTheme` and
`useResolvedTheme`, the ES5 boot script `themeBootScript(options)`, and `themeBoot(options)`, a Vite plugin that puts
that script in the page's `<head>`. Wicket switched first, with its unit test and theme e2e spec passing unchanged.

ro-housing's row in task 59's survey:

| Store file | Key today | Extra |
|---|---|---|
| `web/src/theme.ts` | `ro-housing.theme`, bare-key carry-over | other function names (`readTheme`, `saveTheme`, `applyTheme`) |

## Decisions

All settled. None of them is open.

- **The copy:** `npm run vendor -- theme ro-housing/web`, run from the libraries checkout, writes
  `web/vendor/theme/`. Never edit it; a newer version is vendored over it.
- **The options:** `{ app: "ro-housing", carryOverBareKey: true }`, the same in the store and the plugin. No
  `themeColor`: ro-housing never moved the theme-color meta.
- **`web/src/theme.ts`** becomes:
  `export const { getTheme, setTheme, useTheme } = createThemeStore({ app: "ro-housing", carryOverBareKey: true })`
  from `../vendor/theme/theme.js`, plus `export type { Theme }` from the same file. `THEMES` stays in it: the labels
  are the app's. `readTheme`, `saveTheme` and `applyTheme` go.
- **The call sites are renamed.** `web/src/components/ThemeSwitch.tsx` drops its `useState` and its three calls, and
  passes `value={useTheme()}` and `onValueChange={setTheme}` to its `RadioGroup`, as Wicket's switch does.
- **`web/vite.config.ts`** adds `themeBoot({ app: "ro-housing", carryOverBareKey: true })` from
  `./vendor/theme/theme-vite.js` to its plugins. **`web/index.html`** loses its inline script.
- **`web/src/theme.test.ts`:** the store cases move to `getTheme` and `setTheme`. Cases about the stored state at
  start re-import the module after `vi.resetModules()` for each state (Wicket's pattern), since the store reads storage
  when the module loads. The cases stay: light on a first visit, each choice kept under `ro-housing.theme` and put on
  `<html>`, the bare key carried over once and never written, an unknown value read as light. The "boot script in
  index.html" cases run `themeBootScript({ app: "ro-housing", carryOverBareKey: true })` (from the vendored
  `theme.js`) instead of the script read from `index.html`, and keep their expectations.
- Nothing else changes: the same key, the same switch and labels, light on a first visit.

## Files you OWN

- `web/vendor/theme/` (generated), `web/src/theme.ts`, `web/src/theme.test.ts`,
  `web/src/components/ThemeSwitch.tsx`, `web/index.html`, `web/vite.config.ts`
- `corpus/wiki/status.md`, `corpus/log.md`, and the `docs/` page that says where the boot script lives, if one does

## Files you must NOT touch

- Every other source file, `e2e/`, the vendored copies, other repos.

## What to do

1. Vendor the library; switch `theme.ts`, `ThemeSwitch.tsx`, `vite.config.ts` and `index.html` as decided.
2. Move the tests to the store and the boot-script cases to `themeBootScript`.
3. Build the web client and check that `web/dist/index.html` carries the boot script inside `<head>`.

## Acceptance

- [ ] `npm run check` exits 0, the theme tests in `web/src/theme.test.ts` included.
- [ ] The theme test in `e2e/floor.spec.ts` ("the theme switch: Light, Dark and System, and the island's shadow
      follows") passes unchanged, run the way `docs/testing.md` runs the e2e specs (a scratch database and a scratch
      account).
- [ ] `web/index.html` has no inline script, and the built page has the boot script in `<head>`.
- [ ] `bash corpus/lint.sh` passes.

## Owner steps

- `node cli.ts ro-housing deploy` from the vps-deploy checkout (the web build only).

## Owner decisions

- Asked 2026-12-02 (owner): shared code gathered as libraries in one repository and vendored as compiled copies.
  The theme library, its options and the five follow-up switches are task 54's and task 59's calls.

## Outcome (2026-12-05)

Built in dffb561. `web/vendor/theme/` holds theme 1.0.0. `web/src/theme.ts` is
`createThemeStore({ app: "ro-housing", carryOverBareKey: true })` with `getTheme`, `setTheme` and `useTheme`, plus
`export type { Theme }`, and keeps `THEMES`; `readTheme`, `saveTheme` and `applyTheme` are gone.
`ThemeSwitch.tsx` drops its `useState` and passes `value={useTheme()}` and `onValueChange={setTheme}`.
`web/vite.config.ts` adds `themeBoot` with the same options and `web/index.html` has no inline script. The store
tests re-import the module after `vi.resetModules()` for each stored state and keep every case; the boot-script cases
run `themeBootScript` with the same options and keep their expectations, plus one that `index.html` holds no inline
script. `docs/decisions.md`'s theme entry says where the store and the script come from now.

- **Checks run:** `npm run check` exit 0 (`web/src/theme.test.ts` 14 of 14). `npx vite build` in `web/`: the built
  `<head>` holds the boot script. `e2e/floor.spec.ts`'s "the theme switch: Light, Dark and System, and the island's
  shadow follows" passed unchanged, against the API on a scratch database with a throwaway account and
  `docs/images/demo-seed.mjs`'s 11 listings, and Vite in `web/` over it, as `docs/testing.md` says. `bash corpus/lint.sh`
  passed.
- **Checks skipped:** `brief-board` calls (not reachable from this session).
- **Setup notes:** the API's `postinstall` (`playwright install chromium`) could not download from this session's
  network, so `api/` was installed with `npm ci --ignore-scripts` and `npm rebuild better-sqlite3`. Node here is 22,
  the repo asks for 24; every check passed.
- **Deviations:** the `libraries` repository is local to the owner's machine and was not reachable, so the copy was
  not written by `npm run vendor -- theme ro-housing/web`. It is wicket's vendored theme 1.0.0 (written by that script
  on 2026-12-04), byte for byte, with the README's "Vendored with" line naming `ro-housing/web`, the one line the
  script writes per consumer.
- **Owner steps:** from the libraries checkout, `npm run vendor -- theme ro-housing/web`, then
  `git diff --stat web/vendor/theme` here should be empty. Then `node cli.ts ro-housing deploy` from the vps-deploy
  checkout (the web build only).
