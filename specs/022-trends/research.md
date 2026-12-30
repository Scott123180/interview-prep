# Research: Trends

## R1. Where the numbers come from

- **Decision**: `history.facts()` is the only session source. Each `SessionFact` gains `delivery`
  (the front matter's `delivery` list, metrics only). Scores are the fact's `score` (mean of the
  report's dimension scores) and `dimensions`.
- **Rationale**: the plan, picks and stories already read facts; one reader of session files;
  stat-checked cache (D-109) keeps it fast.
- **Alternatives**: a second index in `trends/` (duplicate reads); reading delivery from
  `history.list()` entries (they do not carry delivery).

## R2. Windows

- **Decision**: current = facts with `day` in `[today − 30, today]`; earlier = `[today − 60,
  today − 30)`; `today` is the plan view's local day (the same clock as the plan and picks).
  Facts with status `active` are dropped.
- **Rationale**: matches 013's `recentGraded` window (`PICK_LIMITS.recentDays`), so "last 30 days"
  means the same thing on Trends and in the coach's pick.

## R3. Type rows and weakest items

- **Decision**: type rows: graded facts (score not null) of the current window grouped by `type`;
  mean of scores rounded to one decimal; count; ordered by taxonomy category order then id.
  Weakest: every dimension score of current graded facts pooled by dimension `id`; name from the
  newest fact; mean rounded to one decimal; the earlier window likewise; lowest current mean first,
  ties by name, top 3; change from `changeOf(current, earlier, 0.2)`.
- **Rationale**: the session score is the readiness input (D-369); pooling per item is what "weakest
  rubric items" means.

## R4. Delivery tiles

- **Decision**: concatenate the delivery entries of the window's facts and use 016's
  `summarizeDelivery` (fillers per minute one decimal, wpm whole, seconds total). Average answer
  length = round(total seconds ÷ answers). With no entries: `delivery: null`. With entries but zero
  total seconds: fillers per minute and wpm are null. Changes: fillers `changeOf(…, 0.5)`, pace
  `changeOf(…, 10)`; the length tile always shows the fixed "target 2–3 min".
- **Rationale**: the same arithmetic as the session's Delivery card, so the numbers agree.

## R5. Readiness trend (the readiness model)

- **Decision**: `readinessOf` keeps its selection (category, layer, round preference) and sorts
  newest first; latest = first 3, earlier = next 3. `previous` = mean of earlier (one decimal) or
  null; `trend = changeOf(mean, previous, 0.2)`. Label unchanged. `ReadinessViewSchema` gets
  `previous` and `trend` as optional nullable fields so existing hand-built rows (tests, picks
  storage in `picks.yaml`) still parse.
- **Shared rule**: `changeOf(current, previous, threshold)` returns `null` when either is null,
  `'steady'` when `|current − previous| < threshold` (with a 1e-9 tolerance for float rounding),
  else `'up'` or `'down'`.
- **Alternatives**: a new readiness formula with recency decay (changes labels people know, more
  tests, not asked for); a separate trend endpoint (two computations of one thing).

## R6. Readiness on the Trends tab

- **Decision**: each type row carries the plan's readiness row whose layer is `foundation`, round
  null, category the type (first match), or null. The web shows it with the existing
  `ReadinessLabel`.
- **Rationale**: the wireframe says the trends feed readiness; showing the foundation label next to
  the average makes the link visible without a new card (logged as an addition in D-366).

## R7. Wording

- Scores: up "↑ from X", down "↓ from X", steady "flat" (wireframe), none: nothing.
- Fillers: up "up from X", down "down from X", steady "steady".
- Pace: same as fillers.
- Readiness number text: `… from N graded sessions, up from X` / `, down from X` / `, steady`.
- Length: `m:ss` (seconds rounded), subline "target 2–3 min".

## R8. E2E data

- **Decision**: the journey writes one graded session dated now (copied from the fixture behavioral
  session with a new id, start time, one extra rubric item scored 1 and two delivery entries) into the
  run's library, then opens History › Trends and checks the three parts. Exact values are unit-tested
  because other journeys add sessions in parallel.
