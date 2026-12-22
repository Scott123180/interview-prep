# Research: System design round (020)

## R1. Excalidraw version, loading and offline assets

- **Decision**: `@excalidraw/excalidraw@0.18.1` (MIT, npm `latest`), imported only by
  `apps/web/src/design/canvas/ExcalidrawCanvas.tsx`, loaded with `React.lazy`. Its CSS
  (`@excalidraw/excalidraw/index.css`) is imported in the same module, so it lands in the lazy chunk
  too. Fonts: Excalidraw 0.18 builds each font URL from `window.EXCALIDRAW_ASSET_PATH` and appends
  `https://esm.sh/@excalidraw/excalidraw@0.18.1/dist/prod/` as a fallback (read in
  `dist/prod/chunk-*.js`, `createUrls`). `canvas/assetPath.ts` sets
  `window.EXCALIDRAW_ASSET_PATH = '/excalidraw-assets/'` and is imported before Excalidraw. A Vite
  plugin (`apps/web/excalidrawAssets.ts`) serves `/excalidraw-assets/fonts/**` from
  `node_modules/@excalidraw/excalidraw/dist/prod/fonts` in dev and copies that folder into the build.
  With our URL working, the browser never reaches the fallback. `optimizeDeps.include` lists the
  package so the dev server pre-bundles it at start instead of reloading the page when the lazy chunk
  first loads. The UI turns off the image tool, load/save/export actions and the theme toggle; the
  main menu and welcome screen are not rendered, so no external links show.
- **Verification**: the E2E journey records every request and asserts none goes to a host other than
  127.0.0.1, and that a font is served from `/excalidraw-assets/fonts/`.
- **Alternatives**: copying fonts into `public/` (14 MB in git); a CDN (not local-first); tldraw
  (licence, D-005 chose Excalidraw).

## R2. Scene → text serializer

- **Decision**: a pure function `serializeDiagram(elements)` in `packages/shared/src/diagramText.ts`
  reading only the fields it needs from each element (defensive: malformed elements are skipped):
  - Live elements only (`isDeleted` false).
  - **Components**: rectangles, ellipses and diamonds. Label = the text element bound to it
    (`containerId`), else the first free text whose centre lies inside it (smallest containing
    shape wins). Unlabeled shapes are named only when a connection needs them ("Unlabeled box 1",
    "Unlabeled ellipse 1", "Unlabeled diamond 1"); the rest are counted. Duplicate labels become
    "Cache (2)". Labels are whitespace-collapsed and cut to 60 characters.
  - **Connections**: arrows, plus lines whose two ends both resolve. An end resolves to its binding's
    element (a bound text resolves to its container), else to the nearest component whose box is
    within 40 px of the end point, else it is unconnected. Symbols: `→` (end head), reversed when
    only the start has a head, `↔` (both), `—` (none), dashed or dotted `⇢` (`↔`/`—` kept).
    The arrow's bound text is the label: `A → B (label)`. One unresolved end: `A → (unconnected)`.
    Both unresolved: counted in "Unconnected arrows: N" (labels quoted). Exact duplicates dropped.
  - **Boundaries**: frames (`name`, else "Frame N") listing their components; outermost groups that
    hold two or more components, named by the group's only free text (then not a note), else
    "Group N".
  - **Notes on canvas**: the remaining free text, quoted, cut to 200 characters.
  - Counts: unlabeled shapes not in a connection, images ("not read").
  - Lists are capped (components 60, connections 80, boundaries 15, notes 20) with "… (+N more)";
    the whole text is capped at 4,000 characters with a cut notice. Order is element order (the
    order things were drawn), so output is deterministic. Empty: "The diagram is empty."
- **Rationale**: matches architecture's example, readable for both the interviewer and the grader,
  structure not geometry (moving a box changes nothing), bounded cost per turn.
- **Alternatives**: sending the JSON (huge, noisy); Mermaid output (harder for unlabeled pieces);
  a PNG (D-005: later option).

## R3. Sending only on change

- **Decision**: the server keeps SHA-256 (16 hex) of the diagram text and of the notes as last sent
  to the interviewer. An answer's message includes `prompts/interviewer/design-diagram.md` /
  `design-notes.md` only when the hash differs. A new provider conversation after a failure (Try
  again) prepends the full board to the resume message. Hashes are in memory only (a restarted app
  has no live session).
- **Alternatives**: hashing the scene JSON (resends on every nudge); sending every time (cost).

## R4. Turn protocol for design sessions

- **Decision**: one question; the opening is `design-open.md`. After each answer: time up → `close`
  (006's `step-close.md`); current phase is Wrap-up → `design-wrap-up` (may `[[END]]`); current
  phase over its timebox → `design-over` (steer to the next phase, `[[NEXT_PHASE]]`); else `design`
  (`[[FOLLOW_UP]]`, or `[[NEXT_PHASE]]` when the phase's goals are covered). Kinds: `[[END]]` in
  `design-wrap-up`, or the `close` step → closing; anything else → follow-up on question 1 (the
  006 follow-up counter is not used, so `followUpsAsked` stays 0). `[[NEXT_PHASE]]` sets
  `suggested` to the next phase (none after Wrap-up). Prompt id `interviewer/system-design`
  (a separate fake script key in E2E).
- **Alternatives**: one long 006 step-follow-up chain (no phase awareness); auto phase changes
  (constitution VI).

## R5. Phase timing

- **Decision**: elapsed time excludes pauses (006's `elapsed()`); the timeline records `at_ms` of
  each phase change; a phase's time used is the sum of its segments (the last one runs to now or
  the end). Budgets: base minutes × session minutes / 45, in whole seconds; question-count sessions
  use the base. States: current; done (visited, not current); skipped (never visited, before the
  furthest visited phase); upcoming.

## R6. History diagram and feedback

- **Decision**: History loads the scene with `GET /api/sessions/:id/diagram` and renders the lazy
  canvas with `viewModeEnabled` (D-323). The feedback report's `design` block holds phases in
  order (`id`, `name`, `budget` and `used` in seconds, `reached`, `comment`) and up to six
  `comments` (each cut to 300 characters); missing grader comments become empty strings.

## R7. Test hook

- **Decision**: in dev builds only, `ExcalidrawCanvas` sets `window.__designCanvas = { draw(skeletons),
  elements() }` where `draw` runs `convertToExcalidrawElements` and `updateScene` (Excalidraw's own
  imperative API), so the E2E draws two labeled boxes and a bound arrow without pointer events.

## R8. Bundle impact

- **Baseline** (before 020, `vite build`): main chunk 706 kB (206 kB gzip). Measured after
  implementation and recorded in `docs/decisions.md`.
