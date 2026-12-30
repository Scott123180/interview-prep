# Research: Offers and negotiation

## R1. Where offer terms live

- **Decision**: one YAML file per role, `offers/<role-slug>.yaml`, whose `role:` names the role;
  `offers/priorities.yaml` holds the priorities. A role whose slug is `priorities` gets
  `offers/priorities--offer.yaml` (`offerSlug`). The folder is read in full on every view (a handful
  of files); there is no index.
- **Rationale**: the wireframes' library layout names `offers/<slug>.yaml`; keeping pay data out of
  `role.yaml` keeps it away from calibration, research and practice requests, which all read the
  role.
- **Alternatives**: terms inside `role.yaml` (rejected: widens exposure, FR-020); a stat-checked
  cache like roles (rejected: YAGNI at this size).

## R2. The first-year estimate

- **Decision**: `yearOne(offer)` = base + round(base × bonus% / 100) + sign-on + (RSU grant value ÷
  vesting years when cliff ≤ 12 months). Result `{ cash: number | null, options: boolean, rsu:
  'counted' | 'cliff' | 'none' }`; `cash` is null when base is missing. Integers only: amounts are
  whole currency units, rounded half up.
- **Rationale**: matches the wireframe (471,750; 253,000 + options) with no valuation model (D-395).
- **Alternatives**: valuing options at a 409A or spread (rejected: needs data the app does not
  hold, D-394).

## R3. Negotiation steps

- **Decision**: pure `negotiationSteps(offers, today)` over open offers sorted by decide-by (none
  last, then company). Per offer, in order: `more-time` (Draft email) when its decide-by is today
  or later and another open offer's decide-by is later or missing; `counter-level` (Role-play) when
  `levelBelow(offer, role)`; else `counter-package` (Role-play); `team-match` (Open) when
  `team_match` is true. A passed deadline gets no `more-time`. Text: "Ferrous decides first (Jan
  24): ask for more time to weigh Northwind" (the later offers named, up to two, "and others"
  beyond); "Counter Ferrous on level, not just base"; "Counter Northwind on the package";
  "Northwind team match: questions for each team".
- **Rationale**: the wireframe's three example steps, deterministic and testable; the coach does the
  judgment in words.
- **Alternatives**: AI-written steps (rejected: spends limits on every view, and the wireframe shows
  rule-like steps).

## R4. Level comparison

- **Decision**: `levelBelow` is true when the offer has a level and the role has a confirmed level
  on the same track and the offer's level sits lower in the scale track's ordered `levels`. The
  "(asked for X)" text uses the role level's name.
- **Rationale**: the confirmed level is the person's own calibrated bar (009); a suggested level is
  only the AI's guess.

## R5. The coach mode

- **Decision**: `COACH_MODES` gains `offers` (label "Offers and negotiation"). Prompt id
  `coach/offers`. The subject is optional (`{ kind: 'offer', id: <role slug> }`: an offer is named by its role's slug everywhere, the file name is derived); front matter
  `offer: <role slug>`. Sources gain `offers: boolean` (default false when absent, D-309 pattern);
  `defaultSources('offers')` = only `offers` on. Role-play is the prompt's behavior, started by the
  starter message (D-393). `CoachHome.offers` lists `{ slug, label }` of open offers for the subject
  line of a new conversation.
- **Rationale**: one coach engine; the conversation file, streaming, Stop, Try again and resume come
  for free.
- **Alternatives**: a practice session with a recruiter persona (rejected, D-393); a separate
  role-play mode (rejected: the wireframe lists one mode).

## R6. Coach context for offers

- **Decision**: a section "Offers" (budget 4,000 characters, `BUDGETS.offers`) with one unit per
  open offer (company, their level, level on the scale and the role's level, currency, base, bonus,
  equity text, sign-on, year-one estimate, team, work, decide-by with days left, notes cut to 300),
  then one line per decided offer, then "Priorities: …" (or "No priorities given."). The offer
  subject adds "The offer to focus on" (the subject offer's unit plus its role's title and rounds).
  A missing subject offer says "This offer was deleted." and the web disables sending.
- **Rationale**: the same section/budget machinery as every other source (D-225).

## R7. Inbox offer kind

- **Decision**: kind `offer` with nullable fields `levelName, currency, base, bonusPercent,
  equityKind ('rsu' | 'options'), equityValue, equityShares, equityPercent, strike, vestingYears,
  cliffMonths, signOn, teamName, teamSize, decideBy`. Numbers are preprocessed (strings with commas
  and spaces become numbers) so the edit form and the AI answer share one schema. At least one field
  must be given. Apply needs `item.role` (else 409 `no_role`), calls `offers.applyTerms(role,
  terms, item.id)`; the change line keeps `before` (the earlier file object or null) and `after`
  (`{ slug, updated }`). Undo calls `offers.restore(slug, before, after.updated)`: refused with 409
  `changed_since` when the offer's `updated` differs; a null `before` removes the file.
- **Rationale**: the story-candidate pattern (D-312): one change, exact Undo, no silent overwrite.

## R8. Privacy line

- **Decision**: Offers shows "Offer terms stay in your library folder. They go to <provider> only
  when you talk to the coach with Offers turned on, and to <extraction provider> when you press
  Extract on an offer letter." The coach context panel, with Offers on, shows "Offer terms go to
  <provider> with your next message." The view carries the coach and extraction `AiUsed` settings.
- **Rationale**: constitution V (state what leaves the machine).

## R9. Routes

- **Decision**: `GET /api/offers` (view), `GET /api/offers/:slug` (form data for a role's offer or a
  blank one prefilled from the role), `PUT /api/offers/:slug` (create or replace, 200/201),
  `PUT /api/offers/:slug/status`, `DELETE /api/offers/:slug`, `PUT /api/priorities`. `:slug` is the
  role slug. All writes go through `writableLibrary` (409 without a library).
