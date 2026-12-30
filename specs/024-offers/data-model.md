# Data model: Offers and negotiation

An offer is named by its role's slug (`role`) everywhere: routes, coach subject, inbox apply. The
file is `offers/<offerSlug(role)>.yaml` (`offerSlug` = the role slug, or `priorities--offer` for a
role slugged `priorities`).

## OfferFile (`offers/<slug>.yaml`, snake_case; `OfferFileSchema`)

| Field | Type | Rules |
|-------|------|-------|
| role | string | entity id pattern; required |
| level_name | string | ≤ 40, optional (their name: "EM II") |
| level | string | a level id; optional; must be on the role's track (checked in the view, else a warning) |
| currency | string | `^[A-Z]{3}$`, default `USD` |
| base | int | 0 … 100,000,000, optional |
| bonus_percent | number | 0 … 200, optional, up to 2 decimals |
| equity | Equity | optional; absent = none |
| sign_on | int | 0 … 100,000,000, optional |
| team | { name?: ≤ 80, size?: int 1 … 100,000 } | optional |
| team_match | boolean | default false (team still to be matched) |
| work | `onsite` \| `hybrid` \| `remote` | optional |
| decide_by | day | YYYY-MM-DD, optional |
| status | `open` \| `accepted` \| `declined` | default `open` |
| notes | string | ≤ 2,000, optional |
| source | `typed` \| `inbox` | default `typed` |
| source_ref | string | inbox item id, optional (with `inbox`) |
| created, updated | ISO time | set by the service |

**Equity** (discriminated by `kind`):
- `rsu`: `value` int 0 … 1,000,000,000 (grant value over the whole vesting), `years` int 1 … 10
  (default 4), `cliff_months` int 0 … 60 (default 12).
- `options`: `shares` int ≥ 1 optional, `percent` number 0 … 100 optional (at least one of the
  two), `strike` number ≥ 0 optional, `years`, `cliff_months` as above.
- Refinement: `cliff_months` ≤ `years × 12` ("The cliff cannot be longer than the vesting.").

## PrioritiesFile (`offers/priorities.yaml`; `PrioritiesFileSchema`)

| Field | Type | Rules |
|-------|------|-------|
| priorities | Priority[] | unique, each one of `PRIORITIES`; stored in list order |
| updated | ISO time | optional |

`PRIORITIES` = `level, scope, team, cash, equity, remote`; labels Level, Scope, Team, Cash, Equity
upside, Remote.

## OfferInput (API body of `PUT /api/offers/:role`; camelCase; `OfferInputSchema`)

`levelName, level, currency, base, bonusPercent, equity ({ kind: 'none' } | rsu | options in
camelCase: value, shares, percent, strike, years, cliffMonths), signOn, team ({ name, size } |
null), teamMatch, work, decideBy, status, notes` — blank strings mean "not given"; same limits as
the file. The role comes from the path.

## Offer (API, camelCase; `OfferSchema`)

The file's fields in camelCase with nulls for absent values, plus `slug` (role slug) and `file`.

## OfferView (`OfferViewSchema`)

| Field | Meaning |
|-------|---------|
| offer | Offer |
| role | `{ slug, company, title, track, levelName, level: { id, name } \| null (confirmed only), archived }` |
| head | "Ferrous Pay · EM II" (company · offer level name, else role level name, else title) |
| levelName | the offer level's scale name, or null |
| askedFor | the role's confirmed level name when `levelBelow`, else null |
| yearOne | `{ cash: number \| null, options: boolean, rsu: 'counted' \| 'cliff' \| 'none' }` |
| daysLeft | whole days from today to decide-by (negative = passed), or null |
| warnings | e.g. "The offer's level is not on the EM track." |

## OffersView (`GET /api/offers`)

| Field | Meaning |
|-------|---------|
| library | a library folder is chosen |
| today | local day |
| open | OfferView[] of open offers of active roles, by decide-by (none last), then company |
| decided | OfferView[] accepted, declined, or role archived (`decidedReason`: accepted/declined/archived) |
| missing | `{ slug, company, title }[]` active roles at stage Offer without an offer |
| roles | `{ slug, name }[]` active roles without an offer (the Add an offer picker) |
| issues | FileIssue[] (unreadable files, offers of unknown roles) |
| priorities | Priority[] |
| steps | NegotiationStep[] |
| mixedCurrencies | more than one currency among open offers |
| coach, extraction | AiUsed of the two jobs (the privacy line) |

## NegotiationStep (computed, not stored)

`{ role: slug, kind: 'more-time' | 'counter-level' | 'counter-package' | 'team-match', text, action:
'draft' | 'roleplay' | 'team' }` (research R3).

## OfferSuggestion: inbox `offer` suggestion (KIND_FIELDS['offer'])

All nullable: `levelName ≤ 40, currency (3 letters), base, bonusPercent, equityKind ('rsu' |
'options'), equityValue, equityShares, equityPercent, strike, vestingYears, cliffMonths, signOn,
teamName ≤ 80, teamSize, decideBy (day)`; numbers accept strings with commas; at least one field
given. Plus `quote` (as every kind).

**Terms patch** (`OfferTerms`, what `applyTerms` takes): the same fields, only the non-null ones
applied. `equityKind` with no matching existing equity starts a new grant with defaults (4 years,
12 months); amounts given without `equityKind` change the existing grant only when it exists, or,
with no grant, start one by inference: `equityValue` means RSUs, `equityShares`, `equityPercent` or
`strike` mean options.

## ChangeLine: inbox change line for an offer

`type: 'offer'`, `role: <role slug>`, `summary: "Offer terms: <company> · <head level>"`, `before:
{ text: <the earlier file's exact text> } | null` (null when the apply created the offer; the exact
text makes Undo byte-exact, SC-005), `after: { slug: <role slug>, updated: <ISO> }`.

## Coach additions

- `COACH_MODES` + `offers`; `COACH_MODE_LABELS.offers` = "Offers and negotiation".
- `CoachSources.offers: boolean` (default false when absent).
- `CoachSubject` + `{ kind: 'offer', id: <role slug> }`; `CoachFrontMatter.offer?: <role slug>`;
  `SubjectView.kind` + `offer`.
- `CONTEXT_PARTS` + `offers`; `BUDGETS.offers` = 4,000.
- `CoachHome.offers: { slug, label }[]` (open offers).

## State transitions

Offer `status`: open ⇄ accepted, open ⇄ declined (via Reopen = open). Deleting removes the file.
Suggestion: pending → applied (offer written) → pending again on Undo.
