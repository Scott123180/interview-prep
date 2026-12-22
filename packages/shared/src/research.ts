import { z } from 'zod';
import { CollectionSummarySchema } from './questionBankApi.ts';
import { ConfirmItemSchema, PreviewResponseSchema } from './importApi.ts';
import { AiUsedSchema, TurnFailureSchema } from './practiceApi.ts';
import { CompanyValueSchema, DaySchema, IsoSchema, text, UrlSchema } from './roles.ts';
import { FileIssueSchema } from './rolesApi.ts';

/** Company research (specs/018-company-research/data-model.md). File keys snake_case, API camelCase. */

export const RESEARCH_SECTIONS = ['products', 'culture', 'values', 'interviews', 'news'] as const;
export const ResearchSectionSchema = z.enum(RESEARCH_SECTIONS);
export type ResearchSection = z.infer<typeof ResearchSectionSchema>;
export const SECTION_LABELS: Record<ResearchSection, string> = {
  products: 'Products and strategy',
  culture: 'Engineering culture and stack',
  values: 'Values and leadership',
  interviews: 'Interview reports',
  news: 'Recent news',
};

export const FINDING_KINDS = ['values', 'persona', 'questions', 'level', 'process'] as const;
export const FindingKindSchema = z.enum(FINDING_KINDS);
export type FindingKind = z.infer<typeof FindingKindSchema>;
export const FINDING_LABELS: Record<FindingKind, string> = {
  values: 'company values',
  persona: 'interviewer persona',
  questions: 'reported questions',
  level: 'level hint',
  process: 'process hint',
};

export const FINDING_STATES = ['pending', 'accepted', 'dismissed'] as const;
export const FindingStateSchema = z.enum(FINDING_STATES);
export type FindingState = z.infer<typeof FindingStateSchema>;

export const FINDING_ACTIONS = ['accept', 'dismiss', 'restore', 'remove'] as const;
export const FindingActionSchema = z.enum(FINDING_ACTIONS);
export type FindingAction = z.infer<typeof FindingActionSchema>;
export const FindingActionRequestSchema = z.object({ action: FindingActionSchema });

/** Timeline actions on a suggestion. */
export const RESEARCH_EVENT_ACTIONS = ['accepted', 'dismissed', 'restored', 'removed'] as const;

export const STALE_AFTER_DAYS = 30;
/** Interview types whose grading adds the company values (D-284). */
export const VALUES_TYPES: readonly string[] = ['behavioral', 'people-management'];
export const PUSHBACKS = ['low', 'medium', 'high'] as const;

export const RESEARCH_LIMITS = {
  findings: 8,
  values: 8,
  questions: 25,
  finding: 400,
  valueName: 80,
  valueDescription: 300,
  personaName: 60,
  personaDescription: 2_000,
  hint: 400,
  title: 200,
  url: 2_000,
  published: 40,
  question: 1_000,
  roleValues: 12,
  valueSources: 6,
} as const;

// ---- The AI's structured answer (unchecked strings; the server checks and cuts them) ----

const AnswerSourceSchema = z.object({ url: z.string(), title: z.string(), published: z.string().nullable() });
const Sourced = { sources: z.array(AnswerSourceSchema) };
export const ResearchAnswerSchema = z.object({
  sections: z.array(z.object({ id: ResearchSectionSchema, findings: z.array(z.object({ text: z.string(), ...Sourced })) })),
  values: z.array(z.object({ name: z.string(), description: z.string(), ...Sourced })),
  persona: z.object({ name: z.string(), pushback: z.enum(PUSHBACKS), description: z.string(), rounds: z.array(z.string()), ...Sourced }).nullable(),
  questions: z.array(z.object({ text: z.string(), category: z.string().nullable(), ...Sourced })),
  level_hint: z.object({ text: z.string(), ...Sourced }).nullable(),
  process_hint: z.object({ text: z.string(), ...Sourced }).nullable(),
});
export type ResearchAnswer = z.infer<typeof ResearchAnswerSchema>;
export type AnswerSource = z.infer<typeof AnswerSourceSchema>;

// ---- The brief file's front matter ----

const Refs = z.array(z.number().int().min(1)).min(1, 'Cite at least one source.');
export const BriefSourceSchema = z.object({
  n: z.number().int().min(1),
  url: UrlSchema,
  title: text(RESEARCH_LIMITS.title),
  accessed: DaySchema,
  published: text(RESEARCH_LIMITS.published).optional(),
});
export type BriefSource = z.infer<typeof BriefSourceSchema>;

const FindingSchema = z.object({ text: text(RESEARCH_LIMITS.finding), sources: Refs });
export type BriefFinding = z.infer<typeof FindingSchema>;
const SectionSchema = z.object({ id: ResearchSectionSchema, findings: z.array(FindingSchema).max(RESEARCH_LIMITS.findings).default([]) });
const State = { state: FindingStateSchema.default('pending') };

const ValuesSuggestionSchema = z.object({
  ...State,
  items: z.array(z.object({ name: text(RESEARCH_LIMITS.valueName), description: text(RESEARCH_LIMITS.valueDescription).optional(), sources: Refs })).min(1).max(RESEARCH_LIMITS.values),
});
const PersonaSuggestionSchema = z.object({
  ...State,
  name: text(RESEARCH_LIMITS.personaName),
  pushback: z.enum(PUSHBACKS),
  description: text(RESEARCH_LIMITS.personaDescription),
  rounds: z.array(text(RESEARCH_LIMITS.valueName)).default([]),
  sources: Refs,
  /** The persona file written on accept, relative to the library. */
  file: z.string().optional(),
});
const QuestionsSuggestionSchema = z.object({
  ...State,
  items: z.array(z.object({ text: text(RESEARCH_LIMITS.question), category: z.string().optional(), sources: Refs })).min(1).max(RESEARCH_LIMITS.questions),
  /** The collection the accepted questions went to. */
  collection: z.string().optional(),
});
const HintSchema = z.object({ ...State, text: text(RESEARCH_LIMITS.hint), sources: Refs });

const SuggestionsSchema = z.object({
  values: ValuesSuggestionSchema.optional(),
  persona: PersonaSuggestionSchema.optional(),
  questions: QuestionsSuggestionSchema.optional(),
  level: HintSchema.optional(),
  process: HintSchema.optional(),
});
export type BriefSuggestions = z.infer<typeof SuggestionsSchema>;
export type ValuesSuggestion = z.infer<typeof ValuesSuggestionSchema>;
export type PersonaSuggestion = z.infer<typeof PersonaSuggestionSchema>;
export type QuestionsSuggestion = z.infer<typeof QuestionsSuggestionSchema>;
export type HintSuggestion = z.infer<typeof HintSchema>;

type RefPath = { refs: number[]; path: (string | number)[] };

/** Every `sources: [n]` list with its path, to check against the sources list. */
function refPaths(brief: { sections: z.infer<typeof SectionSchema>[]; suggestions: BriefSuggestions }): RefPath[] {
  const paths: RefPath[] = [];
  brief.sections.forEach((s, i) => s.findings.forEach((f, j) => paths.push({ refs: f.sources, path: ['sections', i, 'findings', j, 'sources'] })));
  const { values, persona, questions, level, process } = brief.suggestions;
  values?.items.forEach((v, i) => paths.push({ refs: v.sources, path: ['suggestions', 'values', 'items', i, 'sources'] }));
  questions?.items.forEach((q, i) => paths.push({ refs: q.sources, path: ['suggestions', 'questions', 'items', i, 'sources'] }));
  if (persona) paths.push({ refs: persona.sources, path: ['suggestions', 'persona', 'sources'] });
  if (level) paths.push({ refs: level.sources, path: ['suggestions', 'level', 'sources'] });
  if (process) paths.push({ refs: process.sources, path: ['suggestions', 'process', 'sources'] });
  return paths;
}

export const BriefFrontMatterSchema = z
  .object({
    company: text(120),
    title: text(160),
    generated_at: IsoSchema,
    ai: AiUsedSchema,
    dropped: z.number().int().min(0).default(0),
    sources: z.array(BriefSourceSchema).default([]),
    sections: z.array(SectionSchema).default([]),
    suggestions: SuggestionsSchema.default({}),
  })
  .superRefine((brief, ctx) => {
    const numbers = new Set<number>();
    brief.sources.forEach((s, i) => {
      if (numbers.has(s.n)) ctx.addIssue({ code: 'custom', path: ['sources', i, 'n'], message: `Source ${s.n} is listed twice.` });
      numbers.add(s.n);
    });
    const seen = new Set<string>();
    brief.sections.forEach((s, i) => {
      if (seen.has(s.id)) ctx.addIssue({ code: 'custom', path: ['sections', i, 'id'], message: `The section "${s.id}" is listed twice.` });
      seen.add(s.id);
    });
    for (const { refs, path } of refPaths(brief)) {
      refs.forEach((n, i) => {
        if (!numbers.has(n)) ctx.addIssue({ code: 'custom', path: [...path, i], message: `Source ${n} is not in the sources list.` });
      });
    }
  });
export type BriefFrontMatter = z.infer<typeof BriefFrontMatterSchema>;

// ---- API ----

export const BriefSchema = z.object({
  company: z.string(),
  title: z.string(),
  generatedAt: z.string(),
  ai: AiUsedSchema,
  dropped: z.number().int(),
  sources: z.array(BriefSourceSchema.extend({ published: z.string().nullable() })),
  sections: z.array(z.object({ id: ResearchSectionSchema, findings: z.array(FindingSchema) })),
  suggestions: z.object({
    values: ValuesSuggestionSchema.nullable(),
    persona: PersonaSuggestionSchema.nullable(),
    questions: QuestionsSuggestionSchema.nullable(),
    level: HintSchema.nullable(),
    process: HintSchema.nullable(),
  }),
  /** The file's absolute path. */
  file: z.string(),
  /** Whole local days since it was generated. */
  ageDays: z.number().int().min(0),
  stale: z.boolean(),
});
export type Brief = z.infer<typeof BriefSchema>;

export const ResearchViewSchema = z.object({
  slug: z.string(),
  company: z.string(),
  state: z.enum(['none', 'ready', 'invalid']),
  brief: BriefSchema.nullable(),
  issue: FileIssueSchema.nullable(),
  running: z.object({ startedAt: z.string() }).nullable(),
  failure: TurnFailureSchema.nullable(),
  /** The research job's provider, model and effort now. */
  research: AiUsedSchema,
  /** `roles/<slug>/research/`, for the privacy line. */
  folder: z.string(),
  /** The role's accepted values. */
  values: z.array(CompanyValueSchema),
});
export type ResearchView = z.infer<typeof ResearchViewSchema>;

/** One NDJSON line of POST /api/roles/:slug/research. */
export const ResearchEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('started'), startedAt: z.string() }),
  z.object({ type: z.literal('done'), research: ResearchViewSchema }),
  z.object({ type: z.literal('failure'), failure: TurnFailureSchema, research: ResearchViewSchema }),
]);
export type ResearchEvent = z.infer<typeof ResearchEventSchema>;

/** GET /api/roles/:slug/research/questions: the reported questions as import review rows. */
export const ResearchQuestionsPreviewSchema = z.object({ source: z.string(), preview: PreviewResponseSchema });
export type ResearchQuestionsPreview = z.infer<typeof ResearchQuestionsPreviewSchema>;

/** POST /api/roles/:slug/research/questions body and response. */
export const ResearchQuestionsConfirmSchema = z.object({ items: z.array(ConfirmItemSchema).min(1).max(RESEARCH_LIMITS.questions) });
export type ResearchQuestionsConfirm = z.infer<typeof ResearchQuestionsConfirmSchema>;
export const ResearchQuestionsResultSchema = z.object({
  collection: CollectionSummarySchema,
  questions: z.array(z.object({ id: z.string(), title: z.string(), path: z.string() })),
  research: ResearchViewSchema,
});
export type ResearchQuestionsResult = z.infer<typeof ResearchQuestionsResultSchema>;
