# Design system: ro-housing

Direction: **the console, re-ruled.** A retro console in a real mono at reading size: sharp 90 degree corners, one-pixel ink rules, warm paper, one burnt-ochre accent. The one screen is an **island**: the head band and the table or cards read as a single framed surface. Approved on 2026-11-13 on the estate redesign board (see [decisions.md](decisions.md)).

This is a tool, not a brochure. It stays dense and fast to scan, and it takes its hierarchy from size, weight and position, not from decoration.

## Anti-goals

- No rounded corners, anywhere. The global `* { border-radius: 0 !important; }` rule in `styles.css` enforces it, so a dot or a ring is drawn as an SVG circle.
- No blur. Depth is a hard offset and nothing else (see Borders and depth).
- No gradient text, no glassmorphism, no faux-3D inset borders or bevels.
- No second accent. Burnt ochre only.
- No tracked capitals. Sentence case everywhere; the wordmark alone is uppercase.
- Colour is never the only signal: a failed source says `failed` with an icon, a stale row has a ring, a new row has the word `new`.

## Color

Defined in `web/src/styles.css` under `@theme`, as `light-dark(<light>, <dark>)`. `<html data-theme>` (`light`, `dark` or `system`) sets `color-scheme`, so the page follows without a class. A first visit shows light; the choice lives in `localStorage` (`ro-housing.theme`; the bare `theme` is read once to carry an old choice over) and is set in the Account dialog. Use the tokens as Tailwind classes (`bg-panel`, `text-ink-dim`, `border-rule-soft`).

Since 2026-11-29 (brief 35) the neutrals are cool grays instead of warm ones, because the owner asked for gray backgrounds instead of beige. They match the estate's other gray apps. Text, the accent and the state colours didn't change.

| Token | Light | Dark | Role |
|---|---|---|---|
| `paper` | `#eceef1` | `#111316` | The page ground. |
| `panel` | `#ffffff` | `#1d2024` | The island, its rows, the bars, menus and dialogs. |
| `panel-alt` | `#f5f7f8` | `#2b2d30` | The head band, column heads, a row under the pointer. |
| `ink` | `#15140f` | `#edebe4` | Text, the solid button. |
| `ink-dim` | `#58554c` | `#b1ada3` | Secondary text, labels, stale rows. |
| `ink-faint` | `#6f6b62` | `#9a968c` | Placeholders and disabled controls only. |
| `rule` | `#15140f` | `#84878a` | The island's frame and every control's border. |
| `rule-soft` | `#d5d9df` | `#34383e` | Row lines and quiet dividers. |
| `accent` | `#a35100` | `#eb9a4a` | The `new` mark. |
| `accent-soft` | `#f8ecdc` | `#3e2c17` | The chosen menu item. |
| `on-accent` | `#fffdf9` | `#1a1206` | Text on a solid accent. |
| `ok` / `ok-soft` | `#1f6b2a` / `#e3efd8` | `#7fd08a` / `#1e3321` | A source that ran; the toast. |
| `bad` / `bad-soft` | `#a51a1a` / `#f7dcdc` | `#ff8a80` / `#3c1a1a` | A failed source, an error notice. |
| `warn` | `#7f5300` | `#e8b04e` | The source-health line, `+TVA`. |
| `focus` | `#15140f` | `#edebe4` | The focus ring. |

`scrim` is the dialog backdrop. `web/src/contrast.test.ts` reads these pairs from the stylesheet and fails any text pair under 4.5:1, or any rule or focus pair under 3:1, in either theme. Lowest text pair: light `ink-faint` on `panel-alt` 4.53, dark `ink-faint` on `panel-alt` 4.81; lowest edge: dark `rule` on `panel-alt` 3.9.

## Typography

One family: **Source Code Pro**, self-hosted from `@fontsource-variable/source-code-pro` (imported in `main.tsx`), with the system mono as the fallback. Mono is the identity; there is no second face.

| Token | Size / line | Use |
|---|---|---|
| `xs`, `sm` | 12 / 16 | Chips, column heads, helper text, the foot key. Nothing is smaller. |
| `base` | 14 / 20 | Body, table cells, controls. |
| `lg` | 16 / 24 | The desktop price (bold), the phone body and titles. |
| `xl` | 18 / 24 | The wordmark (bold, uppercase, tight), the phone price. |
| `2xl` | 20 / 28 | Dialog titles. |

Weights are 400, 500, 700. Prices and figures use tabular mono digits, so columns align.

## Spacing and rhythm

- Table rows are about 52 px; controls are 36 px (32 px for table actions), and 48 px on a phone.
- The header is 48 px, the footer 40 px; the content column is at most 1168 px with 24 px of padding (16 px on a phone).
- Gaps and padding step through 4, 8, 12, 16 and 24, with a few 5, 6, 7 and 10 px steps inside chips and rows.
- No two cells' text in one row come closer than 8 px (`e2e/shots.spec.ts` checks it).

## Borders and depth

- The default border is `1px solid rule`. In dark, `rule` is a lighter warm grey that still reads 3.9:1 or better on every surface.
- **The island** carries a 3 px hard offset shadow in `rule`, in light only (`shadow-island` with `dark:shadow-none`). In dark the panel steps up by lightness and keeps its edge.
- **Popups** (the Select list, the Dialog) keep the same hard offset in both themes (`shadow-popup`).
- Backdrops use `bg-scrim`. No backdrop blur.

## Components

All interactive parts come from `web/src/components/ui/`, which wrap **Base UI** primitives. Never use a bare `<button>`, `<input>`, `<select>`, or a hand-built modal.

| Primitive | File | Base UI source |
|---|---|---|
| `Button` (default / primary / ghost) | `ui/Button.tsx` | `@base-ui/react/button` |
| `Input`, `Textarea` | `ui/Input.tsx`, `ui/Textarea.tsx` | `@base-ui/react/input`; native |
| `Field`, `FieldLabel`, `FieldDescription` | `ui/Field.tsx` | `@base-ui/react/field` |
| `Select` (takes `items`), `SelectTrigger`, `SelectValue`, `SelectPopup`, `SelectItem` (with a `detail` line) | `ui/Select.tsx` | `@base-ui/react/select` |
| `Dialog` and its parts | `ui/Dialog.tsx` | `@base-ui/react/dialog` |
| `RadioGroup` (the theme switch) | `ui/RadioGroup.tsx` | `@base-ui/react/radio-group` |
| `Panel`, `Island`, `IslandHead` | `ui/Panel.tsx` | none |
| `Badge` (a square chip) | `ui/Badge.tsx` | none |

Beside them: `Icon` (a few 24-unit line icons, drawn here, no icon package), `RunStatus` (the last-run line and the `failed` chip) and `lib/useLayout.ts` (which of the table or the cards to draw).

### Buttons

- **default**: the quiet secondary button, a 1 px rule on the panel. Refresh prompt, Clear search, Retry.
- **primary**: solid ink, flat, bold. Sign in, and Copy in the Refresh prompt dialog. The head band has none: Refresh prompt is never the loudest control.
- **ghost**: no chrome until the pointer is over it. The star on a listing (a toggle with `aria-pressed`, outline when off and filled when on, icon-only, 48 px on a phone).
- A disabled button drops to `ink-faint` on a soft rule.

### No tabs (since 2026-12-05)

Listings is the one screen, so there is no tab bar on a desktop or a phone ([decisions.md](decisions.md), "The Saved
tab and Fill the gaps are dropped"). Until then Listings and Saved were Base UI `Tabs`: folder tabs on a desktop and a
sticky bottom bar on a phone.

### Head band

The island starts with a head band on `panel-alt`, ruled below: the search (a Search box and Max price on the first row, Rooms 1, 2, 3 and 4+ as toggles, the source control and one sort on the second, then the count and Refresh prompt at its end, the source-health line below). On a phone the search box and the max price each take a row and the filters wrap under them at 48 px; the count takes a row and Refresh prompt the next. Refresh prompt opens a dialog (`Refresh from your computer`) with the prompt in a read-only textarea and a Copy button.

### Source health

The source control lists each site with its last run. A source that failed shows a square `failed` chip (an icon and the word, a `bad` border on `bad-soft`, no side stripe). When a source that has run failed on its last run, the line `<site> failed on its last run` sits in the head band, in `warn`.

### Listings table

- Columns: Title, Source, Rooms, m², **Price** (16 px bold, right-aligned, the first stop), €/m², Location, Age, History, Star. Titles take two lines at most, set by the column's width, never a clamp. Prices keep the app's format (`89.000 €`, `1.712 €/m²`) and the `+TVA` marker.
- Widths: the full table from 1200 px; from 960 to 1199 the table with Location under the title, History narrower; two-column cards from 640 to 959; one column below 640.
- `new`: an ochre dot and the word, on a row first seen two days ago or less (the day count the Age column shows, `isNew` in `lib/format.ts`).
- Stale rows (not found by their source's last refresh) are dimmed to `ink-dim`, 4.5:1 or better, and carry a hollow ring before the Age. The foot key says so: `Dimmed: not found by its source’s last refresh.` and `new: first seen 2 days ago or less. A row can be both new and dimmed.`
- Gone listings (`gone_at`) aren't listed at all; with nothing matching the table area says `No listings match.` with a `Clear search` button.
- The `+TVA` marker sits under the price and the €/m² in the table, and beside them on phone cards.
- The rooms toggles are square, ruled cells joined side by side; a pressed one is ink on paper inverted (ink ground, paper text, bold).
- Phone cards lead with the price (18 px bold), then the title, then fixed rows (rooms, m², age; location and source), with a 48 px star.

### Retired screens

The Sources tab retired with brief 43 (2026-12-05): the search URLs live in `api/src/scrape/sources.json`. The Saved tab
(its table, cards, draft form and Edit and Delete) retired with brief 45 the same day: the star on Listings is the
shortlist.

### Dialog

Centered, 1 px rule, the hard offset shadow. Title in `2xl` bold, sentence case. Every dialog closes on Escape or an outside press (the Edit dialog, which ignored an outside press, went with Saved). Footer buttons right-aligned: Cancel then the primary.

### Dirty, error and empty states

An error notice is `bad` text on `bad-soft` with a `bad` border and a Retry button. An empty list is one centered line in the island. A notice or a toast uses the same square border.

## Layout

One column, no sidebar. A sticky 48 px header (the wordmark left, the account at the right), the island, a 40 px footer. Phone (820 px and below): the island sits in 16 px of page padding.

## What this design system is not

Material (no elevation layers, ripples or FABs), Bootstrap, or a brand system. It is a project-local set of opinions about how this app looks and which Base UI parts it composes.
