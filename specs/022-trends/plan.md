# Implementation Plan: Trends

**Branch**: `022-trends` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

## Summary

History's Trends tab is a read-only view computed on each request from what the server already
knows: `history.facts()` (one fact per valid session, with the report's mean score and rubric
dimensions) and the plan view's readiness rows. Facts gain the session's `delivery` list (016's
front matter), so delivery trends need no new reader. A new server module `apps/server/src/trends/`
holds a pure `trendsOf(input)` (type rows, weakest rubric items, delivery tiles over the last 30
days and the 30 before, research R1-R4) and a thin service; `GET /api/trends` serves it.

The readiness model stays in `plan/readiness.ts` (D-181): `readinessOf` now also returns the mean
of the up to three graded sessions before the latest three and a trend from one shared rule,
`changeOf`, in `packages/shared/src/change.ts` (R5). The web `readinessNumber` text adds the trend,
so Plan, Today, Roles and the role's Prep tab show it without screen changes. The Trends tab shows
the foundation readiness label beside each type it has a target for (R6).

Web: `apps/web/src/history/TrendsPanel.tsx` (three cards, empty states, wording helpers in
`trendText.ts`) replaces the placeholder in `HistoryScreen.tsx`.

## Technical Context

**Language/Version**: TypeScript strict, Node.js ≥ 22

**Primary Dependencies**: existing only (Hono, React, zod); no new packages

**Storage**: none new. Reads `sessions/<id>/session.md` (`delivery:`) and `feedback.md` through
008's session index, and `plans/main/plan.yaml` through 012's plan view

**Testing**: Vitest (shared rule and schema, server pure compute, readiness, facts, route in-process
with `app.request`, web components with mocked fetch), one headless Playwright journey

**Target Platform**: local web app (127.0.0.1)

**Project Type**: web application (npm workspaces)

**Performance Goals**: Trends answers in well under 1 s with 500 sessions (the index is
stat-checked and cached, the compute is linear in sessions)

**Constraints**: no AI call, no file written; works at 360 px; full suite < 300 s

**Scale/Scope**: one endpoint, one panel, three cards; readiness rows grow by two fields

## Constitution Check

| Principle | Check |
|-----------|-------|
| I. Spec-first, gated | Spec, clarifications (D-366 to D-370) and this plan precede code; deviations logged |
| II. TDD, fast | Pure functions tested first; one E2E journey; no sleeps; no new slow setup |
| III. Headless E2E | `e2e/trends.spec.ts` headless against the fake provider and the temp library |
| IV. Files are truth | Nothing stored; everything derived from session, feedback and plan files |
| V. AI behind interfaces | No AI call in this feature |
| VI. Suggestions not silent changes | Read-only view; nothing inferred is applied |
| VII. Simple, accessible | One tab, values as text, bars `aria-hidden`, 360 px grid collapses to one column |
| VIII. Small, typed modules | New `trends/` module with a public `index.ts`; it reads history and plan only through their public services; functions ≤ 30 lines |
| IX. Three checks | analyze, code review, converge |

Post-design re-check: passes; no Complexity Tracking entries.

## Project Structure

### Documentation (this feature)

```text
specs/022-trends/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api.md
│   └── ui.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
├── change.ts               # CHANGE_DIRECTIONS, changeOf(current, previous, threshold), thresholds
├── trendsApi.ts            # TrendsViewSchema and parts, TREND_WINDOW_DAYS, ANSWER_TARGET text
└── planApi.ts              # ReadinessViewSchema + previous, trend (optional)

apps/server/src/
├── history/facts.ts        # SessionFact + delivery
├── plan/readiness.ts       # readinessOf + previous, trend
├── trends/
│   ├── compute.ts          # trendsOf: windows, typeTrends, weakestItems, deliveryTrend
│   ├── service.ts          # createTrendsService({ content, history, plans })
│   └── index.ts
├── routes/trends.ts        # GET /api/trends
└── app.ts                  # wiring

apps/web/src/
├── history/TrendsPanel.tsx # the Trends tab
├── history/trendText.ts    # change wording, m:ss
├── history/api.ts          # getTrends
├── history/HistoryScreen.tsx
└── ui/ReadinessLabel.tsx   # readinessNumber adds the trend

e2e/trends.spec.ts
```

**Structure Decision**: a new server module rather than more code in `history/` because Trends
also needs the plan's readiness, and `history` must not depend on `plan` (plan already depends on
history).

## Complexity Tracking

None.
