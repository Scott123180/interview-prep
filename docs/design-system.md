# Design system

A small token-based system (constitution VII). The wireframes are grey on purpose; the app
should be calm, warm and readable. Every color, size and shadow comes from a CSS custom property
in `apps/web/src/styles/tokens.css`. Component styles (`apps/web/src/styles/base.css`) use only
these tokens. A new screen should need no new tokens. If it does, add one here and in
`tokens.css` in the same change.

## Themes

- Light and dark follow the operating system (`color-scheme: light dark`). Each color token is
  one `light-dark(<light>, <dark>)` value, so a theme never needs a second stylesheet.
- There is no manual switch yet (D-012). Adding one means setting `color-scheme` on `:root`;
  the tokens do not change.
- Text and controls meet WCAG AA in both themes. `e2e/a11y.spec.ts` checks every screen with
  axe in both themes.

## Color

| Token | Light | Dark | Use |
|-------|-------|------|-----|
| `--color-bg` | `#f6f5f1` | `#121418` | Page background (warm off-white / near-black) |
| `--color-surface` | `#ffffff` | `#1b1e24` | Cards, nav, inputs |
| `--color-surface-muted` | `#eeede7` | `#23272e` | Hover, badges, quiet fills |
| `--color-border` | `#d9d7cf` | `#353a43` | Dividers, card edges |
| `--color-border-strong` | `#8f8c83` | `#6b7280` | Input and button outlines (3:1 against surfaces) |
| `--color-text` | `#1d2027` | `#e8e9ec` | Body text (14.9:1 / 15.2:1 on bg) |
| `--color-text-muted` | `#585d68` | `#a9afba` | Secondary text, hints, inactive nav (6.1:1 / 8.4:1) |
| `--color-text-on-accent` | `#ffffff` | `#0f1320` | Text on accent fills (6.5:1 / 8.2:1) |
| `--color-accent` | `#2f55c4` | `#8eaaff` | Links, primary buttons, focus ring |
| `--color-accent-hover` | `#24449f` | `#b0c4ff` | Hover state of accent |
| `--color-accent-soft` | `#e7edfb` | `#1e2a47` | Current nav item, selected rows |
| `--color-accent-soft-text` | `#1f3f99` | `#c4d3ff` | Text on accent-soft (8.0:1 / 9.5:1) |
| `--color-success` / `-soft` | `#1b7442` / `#e3f3ea` | `#6fd39b` / `#15301f` | Saved, ready, passed |
| `--color-warning` / `-soft` | `#8a5200` / `#fbefdb` | `#f2b75b` / `#36270f` | Needs attention, config problems |
| `--color-danger` / `-soft` | `#b3261e` / `#fbe7e5` | `#ff8a80` / `#3a1a18` | Errors, invalid fields |

Rules: one accent color only. Status colors carry meaning, so never use them for decoration,
and pair them with text (never color alone).

## Typography

| Token | Value | Use |
|-------|-------|-----|
| `--font-sans` | system UI stack | All text (no web font: the app works offline, D-017) |
| `--font-mono` | system monospace stack | Paths, code, file names |
| `--text-sm` / `-md` / `-lg` / `-xl` / `-2xl` | 0.875 / 1 / 1.125 / 1.375 / 1.75 rem | Hints / body / lead / h2 / h1 |
| `--leading-tight` / `-normal` | 1.25 / 1.55 | Headings / body |
| `--weight-normal` / `-medium` / `-bold` | 400 / 500 / 650 | Body / labels, current nav / headings |

One `h1` per screen (the screen name). Sections use `h2`.

## Space, radius, shadow, layout

| Token | Value | Use |
|-------|-------|-----|
| `--space-1` … `--space-7` | 0.25, 0.5, 0.75, 1, 1.5, 2, 3 rem | Gaps and padding; prefer `gap` over margins |
| `--radius-sm` / `-md` / `-lg` / `-pill` | 4 / 8 / 12 / 999 px | Tags / controls, nav items / cards / badges |
| `--shadow-sm` / `-md` | soft, darker in dark mode | Cards / floating elements (skip link) |
| `--nav-width` | 15 rem | Sidebar width on wide screens |
| `--content-max` | 60 rem | Max width of screen content |
| `--control-height` | 2.5 rem | Minimum height of inputs and buttons (touch target) |
| `--duration-fast` | 120 ms (0 with reduced motion) | Hover transitions only |

## Focus

`--focus-ring` (2 px solid accent) with `--focus-ring-offset` (2 px) on `:focus-visible` for every
interactive element. Never remove an outline without replacing it. `main` receives focus
programmatically after navigation and shows no ring.

## Layout and breakpoints

- **Wide (768 px and up):** sidebar nav on the left (brand, nine items, Settings pinned at the
  bottom behind a divider), content on the right.
- **Compact (below 768 px):** a top bar with the brand and a **Menu** button
  (`aria-expanded`, `aria-controls`); the list opens below it and closes after a choice or
  Escape. Works at 360 px with no horizontal scroll.
- A **Skip to content** link is the first focusable element.

## Components so far (`base.css`)

| Class | What |
|-------|------|
| `.screen` | Vertical stack for a screen's content |
| `.lead` | One-line purpose under the `h1` |
| `.badge` | Small pill, e.g. "Coming in M3" |
| `.card` | A section on a surface with border and soft shadow |
| `.field`, `.input`, `.hint` | Label, input and help text |
| `.button-primary` | The screen's single primary action |
| `.status`, `.status-success`, `.status-error` | Live feedback after an action (`role="status"`) |
| `.notice-warning` | A problem the user should fix (e.g. invalid settings file); also a `<details>` disclosure |
| `.button`, `.button-ghost`, `.link-button` | Secondary and quiet actions; a heading-sized text button |
| `.tabs`, `.tab` | WAI-ARIA tabs (`Tabs.tsx`): roving tab stop, arrow/Home/End keys |
| `.card-grid`, `.category-card`, `.collection-card`, `.card-muted` | Card grids; a pressed collection card uses accent-soft; muted cards for "coming later" placeholders |
| `.chips`, `.chip` | Pill toggle buttons (`aria-pressed`) with a count |
| `.table-wrap`, `.question-table` | A table that scrolls inside its own box at narrow widths |
| `.selection-bar` | Sticky bar of actions on selected rows |
| `.tag-list`, `.tag`, `.plain-list` | Metadata tags and simple bullet lists |
| `.field-error`, `.field-row`, `.checkbox-group`, `.checkbox` | Inline field errors (linked by `aria-describedby`), two-up fields, checkbox groups in a `fieldset` |
| `.visually-hidden` | Text for screen readers only |

## Adding to the system

1. Look for an existing token first.
2. Add the token to `tokens.css` with both light and dark values, and a row here.
3. Check contrast (4.5:1 for text, 3:1 for large text and control edges) and run
   `npm run test:e2e -- e2e/a11y.spec.ts`.
