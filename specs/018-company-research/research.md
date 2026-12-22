# Research: Company research (018)

## R1. The CLI's tool flags for the research job

- **Decision**: keep the existing argv: `--tools WebSearch,WebFetch --allowedTools
  WebSearch,WebFetch` (confirmed with `claude --help` on 2026-12-22: `--tools <tools...>` "Built-in
  tools to make available: "" for none … or tool names"; `--allowedTools` pre-approves them in
  print mode so no permission prompt blocks the run). Every other isolation flag stays
  (`--safe-mode`, `--disable-slash-commands`, `--no-session-persistence`, replaced system prompt,
  private temporary folder). A test asserts the research argv names exactly these two tools in
  both flags and that every other job has `--tools ""` and no `--allowedTools`.
- **Alternatives**: `--restricted` (still exposes file tools); `--permission-mode` (not needed with
  an allow list).

## R2. One call or several focused calls (D-281)

- **Decision**: one call per run producing all five sections and the suggestions. Medium effort,
  15-minute limit (D-289).
- **Rationale**: one press = one call keeps spend predictable; sources are shared between
  sections (a careers page feeds values and culture).
- **Alternatives**: five parallel calls (5× cost, more rate-limit pressure), two calls (overview +
  interview reports) — no clear quality gain to justify double spend.

## R3. Answer shape and checks (D-288)

- The model returns `{ sections: [{ id, findings: [{ text, sources: [{ url, title, published? }] }] }],
  values: [...], persona: {...} | null, questions: [...], level_hint, process_hint }` (see
  data-model.md). URLs are plain strings in the schema; the app checks them (`http:`/`https:`,
  parsable, ≤ 2,000 chars). A finding or suggestion item keeps only its valid sources and is
  dropped when none remain; drops are counted. Sources are de-duplicated by normalized URL (hash
  removed) and numbered 1..n in first-cited order. `accessed` = the run's local date for all
  sources: the agent read them during the run. `published` is an optional free-text date from the
  model, shown beside the citation.
- If no finding survives in any section, the run fails with `invalid_output` and nothing is saved.
- Limits (trim, cut): 8 findings per section, 8 values, 25 questions, 400 chars per finding,
  2,000 chars persona description.

## R4. Brief file (D-287)

- Front matter is the source of truth (validated with zod on read; issues name the file and the
  field path); the body is rendered on every save (title, a dated line with the model, sections
  with findings and `[1][3]` citations, suggestions, numbered sources list). Hand edits to the
  body are not read; hand edits to the front matter are.
- File name `<YYYY-MM-DD>-brief.md` (local date of the run). The newest is the file whose name
  sorts last among names matching `^\d{4}-\d{2}-\d{2}-brief\.md$`; others are kept.

## R5. Run lifecycle (D-289)

- Same shape as grading (007): a `runs` map per role slug with subscribers; `POST` starts or
  joins and streams NDJSON `started` → `done | failure`; the result is written before `done`; a
  failure is kept in memory (shown by `GET` until the next run) and never written. Timeout
  900,000 ms passed to `complete`. The web shows elapsed time from `startedAt`.

## R6. Values in grading (D-290)

- **Decision**: rubric merge plus a prompt variable. When a session has `role` and its type is
  `behavioral` or `people-management` and the role has accepted values, the chosen rubric gets one
  appended dimension `{ id: company-values, name: "Company values", description: "How the answers
  show <Company>'s stated values: A; B; C.", signals: ["A: description", …] }` and the grader
  request's `company_values` variable holds a "# Company values (<Company>)" section asking to
  score that dimension. Without values the variable is the empty string. The checker already
  requires every rubric dimension, so the score is guaranteed. The report gains optional
  `values: { company, names }`.
- **Alternatives**: annotations only (no score; the wireframe says "extra rubric items"); writing
  a role rubric file (duplicates the base rubric and goes stale).

## R7. Persona from research (D-291)

- Persona front matter accepts `source: research`, `role: <slug>`, `sources: [url]`. File name
  `<role-slug>-<slugify(name)>` (truncated to 80 chars), numbered `-2`, `-3` when taken in the
  library or the snapshot. `rounds` from the suggestion when given.
- Practice: the setup form lists a persona with `role` only when the setup's role matches; its
  label gets " (from research)". `applyRole` picks the role's research persona when the round
  names no persona. The practice service refuses a persona tied to another role
  (`invalid_setup`, field persona).

## R8. Reported questions (D-292, D-293)

- Preview: entries `{ text, category, subcategory? }` → `importer.previewRecords("<Company>
  research", entries)`. Confirm body `{ items: ConfirmItem[] }` keyed back to the suggestion's
  questions by normalized text to attach each `source_url` (first source of the matching
  question; none if the text was edited beyond recognition — then the brief's first source of the
  question at the same index is used; rows keep their index in `key`).
- Writer: `BatchItem.extra` (new) is passed to `renderQuestionFile` as extra front matter keys
  (`verified: false`, `source_url`). Because these keys are not in `KNOWN_KEYS`, the edit form
  keeps them (D-047 rule) — editing a reported question keeps it unverified.
- Collection: the hand collection in the library whose name is exactly "Reported: <Company>" is
  extended with `update(id, { add })`; otherwise `create(name, { description, questions })`.
- The suggestion becomes `accepted` with `collection: <id>` and the timeline gets an `accepted`
  event naming the count.

## R9. Hints on Overview (D-294)

- Overview fetches `GET /api/roles/:slug/research` (the roles module does not import research;
  research imports roles). Pending hints render under the Level card and the Interview process card
  as "From research: <text>" with citations and Dismiss.

## R10. What is sent (D-295)

- `prompts/research/company.md` variables: `company`, `title`, `track_name`, `level_name` (the
  company's level name or "not given"), `app_level` (the confirmed or suggested level's name or
  "not set"), `job_description` (or "not given"), `today`, `categories` (the taxonomy's category
  ids and names, app data, to label reported questions). A test renders the request from a role
  carrying notes, contacts, links and a lesson, and asserts none of them appear.
