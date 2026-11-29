# Brief 35: The page sits on gray, not beige

**Depends on:** nothing.

**Builder:** Sonnet.

**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

## Context

On 2026-11-29 the owner said: "For my app backgrounds, i would like to have gray tones instead of beige." ro-housing is one of
the five apps whose page sits on a warm ground today (Shelfmark, Lantern, Almanac, ro-housing and Atrium); the
estate's other apps are already gray, and Mercatus keeps its brand palette. Its tokens, in `web/src/styles.css`: `--color-paper` `light-dark(#f3f2ee, #11110f)` and `--color-rule-soft` `light-dark(#d6d3c9, #3d3b35)` (`--color-rule` is ink, and stays).

## Decisions

All settled. None of them is open.

- **The same neutral grays in all five apps**, slightly cool, like brief-board's, Satchel's and Gazette's grounds:

  | Role | Light | Dark |
  |---|---|---|
  | the page (ground, paper, page) | `#eceef1` | `#111316` |
  | a surface (cards, the table box, menus) | `#ffffff` | `#1d2024` |
  | a sunk fill (inputs, wells) | `#e2e5e9` | `#0b0c0e` |
  | the hairline | `#d5d9df` | `#34383e` |

  Map each of the app's tokens onto the role it plays; a token between two roles takes the nearer one, by OKLCH
  lightness.
- **The page and a surface stay clearly apart**: at least 5 points of OKLCH lightness in both modes (the table above gives 5.2 and 5.6),
  computed in the outcome. Every surface keeps its hairline edge.
- **Only the neutrals change.** Text, accent, state colours and the type stay. Every text and control pairing still
  meets its WCAG contrast after the change (4.5:1 body text, 3:1 large text and control edges): check each.
- **Overrides an approved palette:** the owner's ask wins over the warm ground of the approved design. Update the app's
  design record (`DESIGN.md` and the wiki page that lists the palette) to the new values, with the date and the reason.

## Files you OWN

- `web/src/styles.css` (the neutral tokens only), any test that pins their values
- the app's design record and `corpus/` pages for this brief: the outcome, `log.md`

## Files you must NOT touch

- Components, layout, type, the accent and state colours.

## Steps

1. Before shots: the listings, the Saved tab, at 1280x800 light and 390x844 dark.
2. Change the tokens; fix any test that pinned them.
3. After shots, the same screens and sizes; the lightness gaps and the contrast pairs in the outcome.

## Acceptance

- [ ] No neutral token in `web/src/styles.css` keeps a warm hue (OKLCH hue between 30 and 110 with chroma over 0.005).
- [ ] The page to surface gap meets the numbers above, and every text pairing meets WCAG, as the outcome lists.
- [ ] Before and after shots are in the brief's verify folder.
- [ ] `npm run check` exits 0.

## Owner steps

- Look at the before and after shots.
- `node cli.ts ro-housing deploy` from the vps-deploy checkout.

## Owner decisions

- Asked 2026-11-29 (owner): gray tones instead of beige for the app backgrounds. The exact grays, the gap rule and the
  five apps are the controller's calls, matching the estate's gray apps.

## Outcome

Built 2026-11-29, inline in the main session.

- **Tokens** (`web/src/styles.css`): paper `#eceef1`/`#111316`, panel `#ffffff`/`#1d2024`, rule-soft
  `#d5d9df`/`#34383e`, from the shared table. Panel-alt (the head band, column heads, the current tab, a row
  under the pointer) sits between paper and panel. On light, keeping its old offset below the paper would have
  put ink-faint on it at 4.36, so it sits halfway between paper and panel instead: `#f5f7f8` (OKLCH 97.5). On
  dark it keeps its old offset above the paper: `#2b2d30`. The light rule is ink and stays. The dark rule was
  a warm gray (`#8a867b`, hue 90, chroma 0.017), so it became `#84878a` at its old luminance. The light
  scrim moved from `rgb(21 20 15)` to `rgb(17 19 22)`.
- **No warm neutral left:** paper, panel, panel-alt, rule-soft and the dark rule all pass the hue check.
- **Page to surface gap**, OKLCH lightness: light 94.8 → 100.0 (5.2), dark 18.6 → 24.2 (5.6).
- **Contrast:** `web/src/contrast.test.ts` checks every text and edge pairing against paper, panel and
  panel-alt in both modes, and all 56 pass. The lowest are light ink-faint on paper (4.57, was 4.74), light
  accent on paper (4.84) and the dark rule on panel-alt (3.82, at least 3:1).
- **Shots:** `corpus/verify/2026-11-29-gray-not-beige/`, before and after for Listings and Saved at 1280x800
  light and 390x844 dark (full page, `e2e/shots.spec.ts` against the dev servers with a scratch database and
  `docs/images/demo-seed.mjs`). A pixel sample of the ground reads `#f3f2ee` → `#eceef1` and `#11110f` →
  `#111316`.
- **Checks:** `npm run check` passed.
- **Seen, not this brief's:** in the Saved table at 1280 px, the `+TVA` marks of the Freidorf row overlap the
  price and €/m² columns. Only colours changed here, so the overlap was there before.
