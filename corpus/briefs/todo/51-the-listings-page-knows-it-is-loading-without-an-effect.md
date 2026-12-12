# Brief 51: The listings page knows it is loading without an effect

**Depends on:** nothing.

**Builder:** Sonnet: one page and its test.

**Before you start:** run `brief-board guide`.

## Context

One React warning is left in the web app. `ListingsPage` switches "loading" on from inside an effect, so each new search draws the page twice, once still showing the old list as if it answered the new search. Working the loading state out while drawing fixes both, and the lint rule can be an error again. The owner asked for the leftover lint work on 2026-12-12.

## What is there (read 2026-12-12)

`web/src/pages/ListingsPage.tsx`: `reload()` calls `setLoading(true)` and runs from an effect on every change of `search` (line 99). `latest` guards against an older answer arriving last. The other pages the old note named are fixed or gone.

## Decisions

All settled. None is open.

- **Loading is derived.** The page keeps which `search` the shown list answers, beside the list. It is loading while that isn't the current `search` and no error has arrived for it.
- **The request stays in the effect**, and the `latest` guard stays. State is set only after an answer or a failure.
- **What the owner sees stays:** the same spinner, the same error text, the same list while the next one loads.
- **The rule becomes an error:** the block `ro-housing-web/react-hooks-warns` leaves `web/eslint.config.js`.
- **The API's own copy of the house compiler flags is a standing exception**, not debt: its Docker stage copies only `api/`, so a base file one folder up isn't there. It moves from the todo to the wiki, with "change it by hand when the house base changes".

## Files you OWN

- `web/src/pages/ListingsPage.tsx`, `web/src/pages/ListingsPage.test.tsx`, `web/eslint.config.js`
- `corpus/todos/the-rules-and-flags-left-lowered-for-now.md` (closes), `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- `api/`, the search's address format, the other pages

## Steps

1. Add a test that fails today: change the search, and before the answer arrives the page is loading from its first draw. Add one where two searches overlap and the older answer comes last.
2. Derive the state. Remove the lint block.
3. Put the API flags' line in `corpus/wiki/status.md` and close the todo.

## Acceptance

- `npx eslint src` in `web/` reports no `react-hooks/*`, with the rule as an error.
- `npm run check` passes.

## Owner steps

- Deploy ro-housing (web only).
