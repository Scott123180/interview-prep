# Implementation Plan: Offers and negotiation

**Branch**: `024-offers` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

## Summary

Offers are library files `offers/<role-slug>.yaml` (one per role), with the person's priorities in
`offers/priorities.yaml`. A new server module `apps/server/src/offers/` reads, validates and writes
them atomically through one queue and builds the Offers view on read: open offers ordered by
deadline with the computed first-year estimate and level warning, roles at stage Offer without an
offer, decided offers, file problems, the priorities and the negotiation steps. All arithmetic and
the step rules are pure functions in `packages/shared/src/offers.ts` (research R2, R3), so the web,
the server and the coach context read the same numbers. No AI call is made by the module.

The negotiation coach is 015's coach: a new mode `offers` ("Offers and negotiation", prompt
`prompts/coach/offers.md`) on the same `coach` job and long-lived conversation, with an offer as a
new subject kind and a new context source `offers` (on by default only in this mode, D-393). The
Offers screen's step buttons open `/coach?mode=offers&offer=<slug>&from=<draft|roleplay|team>` with
a starter message; nothing is sent until Send.

Inbox extraction gains a suggestion kind `offer` (offer terms with a quote). Applying it calls the
offers module's `applyTerms` (create, or change only the given fields), logs the earlier file in the
inbox change line, and Undo calls `restore` only while the offer's `updated` time is unchanged
(the story-candidate pattern, D-312).

Web: `apps/web/src/offers/` (OffersScreen at `/offers`, OfferFormScreen at `/offers/:role/edit`),
the Roles board's Compare offers link, the coach mode chip, subject line, the Offers context toggle
with its privacy line, and the inbox offer suggestion's sentence and edit fields.

## Technical Context

**Language/Version**: TypeScript strict, Node.js ≥ 22

**Primary Dependencies**: existing only (Hono, React, zod, yaml); no new packages

**Storage**: new `offers/<role-slug>.yaml` and `offers/priorities.yaml` in the library
(contracts/files.md); coach conversation front matter gains `offer:` and `sources.offers`

**Testing**: Vitest (shared arithmetic, steps and schemas; server offer files, service, inbox apply
and undo, coach context and subject with the fake provider and a temp library; routes in-process;
web components with mocked fetch), one headless Playwright journey `e2e/offers.spec.ts`

**Target Platform**: local web app (127.0.0.1)

**Project Type**: web application (npm workspaces)

**Performance Goals**: the Offers view reads a handful of small files, well under 100 ms

**Constraints**: no new AI job; the coach and extraction are the only jobs that may see offer
terms (FR-020); works at 360 px; full suite < 300 s

**Scale/Scope**: a few offers; one new screen, one form, one coach mode, one inbox kind

## Constitution Check

| Principle | Check |
|-----------|-------|
| I. Spec-first, gated | Spec, clarifications (D-393 to D-397) and this plan precede code; deviations logged |
| II. TDD, fast | Pure arithmetic and step rules tested first; service against a temp library; one E2E journey |
| III. Headless E2E | `e2e/offers.spec.ts` headless against the fake provider and the temp library |
| IV. Files are truth | Offers and priorities are YAML files with zod schemas naming file and field; the view is derived on read; the prompt is a file |
| V. AI behind interfaces | No new job; the mode runs on `forJob('coach')`, the inbox kind on `forJob('extraction')`; the panels name the provider |
| VI. Suggestions not silent changes | Offer terms from a letter are a suggestion with its quote, applied by the person, logged with Undo |
| VII. Simple, accessible | One primary action per screen (Add/Save offer; the steps' buttons are secondary to the table); a real table with header cells; 360 px scrolls the table inside its card |
| VIII. Small, typed modules | New `offers/` module with `index.ts`; inbox and coach use it only through its public service; functions ≤ 30 lines |
| IX. Three checks | analyze, code review, converge |

Post-design re-check: passes. One Complexity Tracking entry (a new library folder, already named in
the wireframes' library layout).

## Project Structure

### Documentation (this feature)

```text
specs/024-offers/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api.md
│   ├── files.md
│   └── ui.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
├── offers.ts            # PRIORITIES, OfferFileSchema, PrioritiesFileSchema, OfferInputSchema,
│                        # OfferTermsSchema, yearOne, equityText, negotiationSteps, levelBelow,
│                        # offerHead, OffersView/OfferView schemas, offerSlug
├── inbox.ts             # 'offer' suggestion kind (KIND_FIELDS, answer + stored schemas)
├── coach.ts             # mode 'offers', sources.offers, subject kind 'offer', front matter offer,
│                        # CONTEXT_PARTS + 'offers', CoachHome.offers
└── index.ts             # export offers

prompts/coach/offers.md          # the mode's prompt (FR-014)
prompts/extraction/inbox-system.md  # the offer kind

apps/server/src/
├── offers/
│   ├── file.ts          # read/render offer and priorities files; list the folder
│   ├── service.ts       # createOfferService({ content, roles, now }): view, get, save, remove,
│   │                    # setStatus, setPriorities, applyTerms, restore, subject
│   └── index.ts
├── routes/offers.ts     # /api/offers…, /api/priorities
├── inbox/service.ts     # apply and undo of the offer kind through options.offers
├── inbox/rules.ts?      # (unchanged: offer is not a role rule)
├── coach/sources.ts     # offer subject, offers source
├── coach/context.ts     # offers section and offer subject section
├── coach/service.ts     # subject check for the offers mode; home.offers
└── app.ts               # wiring: offers after roles; passed to inbox and coach

apps/web/src/
├── offers/
│   ├── OffersScreen.tsx     # /offers: table, add, decided, problems, privacy line
│   ├── OfferTable.tsx       # the comparison table
│   ├── PrioritiesCard.tsx   # chips, saved on change
│   ├── NegotiationCard.tsx  # steps with actions
│   ├── OfferFormScreen.tsx  # /offers/:role/edit
│   ├── offerForm.ts         # form values ↔ OfferInput, errors
│   ├── format.ts            # money, equity, total, step links
│   ├── api.ts
│   └── index.ts
├── coach/CoachScreen.tsx, ContextPanel.tsx, format.ts   # mode, subject, toggle, starters
├── inbox/editForm.ts, format.ts, SuggestionRow.tsx      # offer kind
├── roles/RolesScreen.tsx    # Compare offers link
└── App.tsx                  # routes

e2e/offers.spec.ts
e2e/fixtures/ai-script.yaml      # coach/offers reply
e2e/screenshots/screens.ts       # offers screen, offer form, coach in offers mode
```

**Structure Decision**: a new server module, because offers are their own file type that the roles,
inbox and coach modules read; roles must not depend on the coach or inbox, and the coach and inbox
reach offers only through the module's public service.

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected |
|------|-----------|-----------------------------|
| New library folder `offers/` (architecture lists roles, inbox, plans, sessions, stories, collections, loops) | The wireframes' library layout names `offers/<slug>.yaml`; offer terms are their own record with a lifecycle (open, accepted, declined) | Keeping terms in `role.yaml` would mix sensitive pay data into the file every role job reads (calibration, research, practice), widening what could leave the machine |
| `inbox/service.ts` `applyToRole` grows a third non-role branch (offer beside story) | Offer terms change an offer file, not `role.yaml` | A generic "applier" registry is speculative for two kinds (YAGNI) |
