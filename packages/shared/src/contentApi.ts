import { CodingProblemSummarySchema } from './coding.ts';
import { z } from 'zod';
import {
  CollectionKinds,
  DifficultySchema,
  EntityIdSchema,
  PersonaKinds,
  PushbackLevels,
  QuestionFilterSchema,
  QuestionSourceSchema,
  ReferenceSchema,
  RubricDimensionSchema,
  TrackSchema,
} from './content.ts';

/** In-memory and API shapes for content (specs/002-content-library/data-model.md). API keys are camelCase (D-031). */

export const Origins = ['built-in', 'library'] as const;
export const OriginSchema = z.enum(Origins);
export type Origin = z.infer<typeof OriginSchema>;

/** Where an item came from: its root, path relative to the root, and absolute file. */
const Located = { origin: OriginSchema, path: z.string(), file: z.string() };

export const QuestionSchema = z.object({
  id: z.string(),
  title: z.string(),
  text: z.string(),
  category: z.string(),
  subcategory: z.string(),
  tracks: z.array(TrackSchema),
  levels: z.array(z.string()),
  difficulty: DifficultySchema.optional(),
  tags: z.array(z.string()),
  followUps: z.array(z.string()),
  signals: z.array(z.string()),
  /** Why interviewers ask it, common pitfalls and cited sources (032). */
  whyAsked: z.string().optional(),
  pitfalls: z.array(z.string()),
  references: z.array(ReferenceSchema),
  rubric: z.string().optional(),
  starterCode: z.string().optional(),
  tests: z.array(z.object({ input: z.string(), expected: z.string() })).optional(),
  /** The coding problem without hidden tests, hints or reference complexity (021). */
  coding: CodingProblemSummarySchema.optional(),
  source: QuestionSourceSchema,
  /** false: reported by candidates, not verified (018). */
  verified: z.boolean().optional(),
  sourceUrl: z.string().optional(),
  ...Located,
});
export type Question = z.infer<typeof QuestionSchema>;

export const QuestionSummarySchema = QuestionSchema.omit({ text: true, followUps: true, signals: true, whyAsked: true, pitfalls: true, references: true, rubric: true, starterCode: true, tests: true, coding: true });
export type QuestionSummary = z.infer<typeof QuestionSummarySchema>;

/** GET /api/questions query. */
export const QuestionQuerySchema = QuestionFilterSchema.extend({ collection: z.string().optional() });
export type QuestionQuery = z.infer<typeof QuestionQuerySchema>;

/** GET /api/questions response. */
export const QuestionListSchema = z.object({ questions: z.array(QuestionSummarySchema), total: z.number().int() });
export type QuestionList = z.infer<typeof QuestionListSchema>;

export const LoadIssueSchema = z.object({
  file: z.string(),
  origin: OriginSchema,
  field: z.string(),
  message: z.string(),
  severity: z.enum(['error', 'warning']),
});
export type LoadIssue = z.infer<typeof LoadIssueSchema>;

/** GET /api/content/issues response. */
export const ContentIssuesSchema = z.object({ issues: z.array(LoadIssueSchema), loadedAt: z.string() });
export type ContentIssues = z.infer<typeof ContentIssuesSchema>;

/** GET /api/taxonomy response. */
export const TaxonomyWithCountsSchema = z.object({
  total: z.number().int(),
  categories: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      description: z.string().optional(),
      rounds: z.array(z.string()).optional(),
      questionCount: z.number().int(),
      subcategories: z.array(z.object({ id: z.string(), name: z.string(), questionCount: z.number().int() })),
    }),
  ),
});
export type TaxonomyWithCounts = z.infer<typeof TaxonomyWithCountsSchema>;

export const RubricSchema = z.object({
  id: EntityIdSchema,
  name: z.string(),
  description: z.string().optional(),
  categories: z.array(z.string()),
  tracks: z.array(TrackSchema).optional(),
  dimensions: z.array(RubricDimensionSchema),
  ...Located,
});
export type Rubric = z.infer<typeof RubricSchema>;

export const PersonaSchema = z.object({
  id: EntityIdSchema,
  name: z.string(),
  kind: z.enum(PersonaKinds),
  pushback: z.enum(PushbackLevels),
  voice: z.string().optional(),
  rounds: z.array(z.string()).optional(),
  /** Built from company research for one role (018). */
  source: z.enum(['research']).optional(),
  role: z.string().optional(),
  sources: z.array(z.string()).optional(),
  /** How this interviewer makes small talk (028). */
  smallTalk: z.string().optional(),
  description: z.string(),
  ...Located,
});
export type Persona = z.infer<typeof PersonaSchema>;

export const CollectionSchema = z.object({
  id: EntityIdSchema,
  name: z.string(),
  description: z.string().optional(),
  kind: z.enum(CollectionKinds),
  questions: z.array(z.string()).optional(),
  filter: QuestionFilterSchema.optional(),
  ...Located,
});
export type Collection = z.infer<typeof CollectionSchema>;
