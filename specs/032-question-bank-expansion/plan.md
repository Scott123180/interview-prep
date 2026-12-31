# Implementation Plan: Question bank expansion (research-backed)

**Branch**: `032-question-bank-expansion` | **Date**: 2026-12-31 | **Spec**: [spec.md](spec.md)

## Summary

Grow the built-in bank from 33 to about 330 non-coding questions, each with `why_asked`, signals,
`pitfalls`, follow-ups and `references`, written in our own words from researched blogs and
well-known books. Code changes are small: three optional front matter keys in the shared question
schema and API shape, carried through the question writer, shown on the question detail screen and
given to the coach; the plan catalog cap becomes balanced across categories; eleven taxonomy
subcategories are added. Content quality (counts, required fields, deduplication) is enforced by
seed tests that read the bank once.

## Technical Context

**Language/Version**: TypeScript 6 (strict), Node ≥ 22.18
**Primary Dependencies**: zod (schemas, `packages/shared`), gray-matter + yaml (loader), React 19 (detail screen), Hono (API)
**Storage**: Markdown files with YAML front matter in `content/questions/<category>/<subcategory>/<id>.md` (constitution IV)
**Testing**: Vitest (unit, integration, jsdom screens), Playwright headless (E2E against built-in bank + fixture library)
**Target Platform**: local web app (server + Vite)
**Project Type**: web application (npm workspaces: `apps/server`, `apps/web`, `packages/shared`)
**Performance Goals**: library load of ~380 question files stays well under 1 s; full suite < 300 s
**Constraints**: no copied source text; no invented sources; files stay hand-editable; existing files stay valid
**Scale/Scope**: ~300 new Markdown files, ~11 taxonomy entries, ~6 source files changed

## Constitution Check

| Principle | Check | Status |
|-----------|-------|--------|
| I Spec-first | Full speckit chain, decisions in `docs/decisions.md` | Pass |
| II TDD, fast | Schema, writer, detail screen, coach context and plan catalog changes are test-first; content checks are seed tests that load the bank once per file (`beforeAll`); near-duplicate check is O(n²) over ~330 short texts (~55k set comparisons, < 100 ms) | Pass |
| III E2E headless | Existing question-bank and question journeys cover the screens; one assertion added for the new detail sections | Pass |
| IV Files | New keys are plain YAML; schema validated at load with file + field errors | Pass |
| V AI behind interfaces | Coach context only gains text lines; no provider change | Pass |
| VI Suggestions | No AI inference added | Pass |
| VII Accessible UI | New sections are headed cards with lists and links; links open in new tab with `rel="noreferrer"` | Pass |
| VIII Small modules | Detail screen gets small components; no cross-module internals | Pass |
| IX Review | analyze, code review, converge | Pass |

## Design

1. **Schema** (`packages/shared/src/content.ts`): `QuestionFrontMatterSchema` gains `why_asked: Text.optional()`, `pitfalls: TextList`, `references: z.array(ReferenceSchema).default([])`. `ReferenceSchema`: `title` (Text), `author`, `publisher` (Text, optional), `year` (int 1900–2100, optional), `url` (WebUrlSchema, optional), `accessed` (YYYY-MM-DD, optional). API `QuestionSchema` (`contentApi.ts`) gains `whyAsked?`, `pitfalls`, `references`; `QuestionSummarySchema` omits all three; `toSummary` strips them.
2. **Loader** (`apps/server/src/content/parse.ts` `toQuestion`): maps `why_asked` → `whyAsked` (only when present).
3. **Writer** (`questionBank/questionFile.ts`): `KNOWN_KEYS` gains `why_asked`, `pitfalls`, `references` in file order (after `tags`: `why_asked`, `signals`, `pitfalls`, `follow_ups`, `references`); `KeptFields` gains them; `keptFromQuestion` copies them. Round-trip test over every built-in question already exists (SC-003 of 003).
4. **Detail screen** (`apps/web/src/questionBank/QuestionDetailScreen.tsx`): `WhyCard` (paragraph), pitfalls `ListCard` and `ReferencesCard`, each only when present (D-508).
5. **Coach** (`apps/server/src/coach/context.ts`): question head gains "Why interviewers ask it: …" and "Common pitfalls: …" when present.
6. **Plan catalog** (`apps/server/src/plan/request.ts` `catalog`): round-robin by taxonomy category (D-510); questions whose category is not in the taxonomy come last.
7. **Taxonomy** (`content/taxonomy.yaml`): eleven subcategories with keywords (D-506); `seed.test.ts` FR_024 shape updated. Story competency columns grow by four (behavioral `growth-feedback`, `delivery-pressure`; people-management `team-health`, `execution-planning`).
8. **Content**: authored in batches per category in a scratch YAML format and rendered to one Markdown file per question by a one-off generator in the scratchpad (not committed; the files are the source of truth). References come from a registry of verified web sources (fetched 2026-12-31) and well-known books cited by title and author.
9. **Seed tests** (`apps/server/src/content/seed.test.ts`, new `seedQuality.test.ts`): counts per category/subcategory/level/track, required fields, references well-formed (web ones have `accessed`), no normalized duplicate text/title, no near-duplicate pair above a Jaccard threshold on word sets, no exact match with the E2E import fixtures.

## Project Structure

### Documentation (this feature)

```text
specs/032-question-bank-expansion/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/question-file.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/content.ts, contentApi.ts           # schema + API shape
apps/server/src/content/parse.ts, query.ts              # loader, summary
apps/server/src/content/seed.test.ts, seedQuality.test.ts
apps/server/src/questionBank/questionFile.ts            # writer keeps new keys
apps/server/src/coach/context.ts                        # coach context
apps/server/src/plan/request.ts                         # balanced catalog
apps/web/src/questionBank/QuestionDetailScreen.tsx      # new sections
content/taxonomy.yaml, content/questions/**             # content
e2e/question-bank.spec.ts                               # detail sections
```

**Structure Decision**: existing web-app layout; no new modules.

## Complexity Tracking

No constitution deviations. No architecture deviations: content stays in `content/`, schema in `packages/shared`.
