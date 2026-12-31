import { CodingProblemSchema } from './coding.ts';
import { z } from 'zod';

/**
 * Schemas for content files (specs/002-content-library/contracts/files.md). Files use the
 * wireframes' snake_case keys. Unknown keys are dropped, never errors (D-030).
 */

export const ENTITY_ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const LEVEL_ID_PATTERN = /^[a-z0-9]+(_[a-z0-9]+)*$/;

export const EntityIdSchema = z
  .string()
  .regex(ENTITY_ID_PATTERN, 'Use lowercase letters, digits and single hyphens, like "people-underperformer".');
export const LevelIdSchema = z.string().regex(LEVEL_ID_PATTERN, 'Use a level id from the scale, like "senior_em" or "staff".');

export const Tracks = ['em', 'ic'] as const;
export const TrackSchema = z.enum(Tracks);
export type Track = z.infer<typeof TrackSchema>;

export const Difficulties = ['easy', 'medium', 'hard'] as const;
export const DifficultySchema = z.enum(Difficulties);
export type Difficulty = z.infer<typeof DifficultySchema>;

export const QuestionSources = ['built-in', 'mine', 'imported', 'ai', 'research'] as const;
export const QuestionSourceSchema = z.enum(QuestionSources);
export type QuestionSource = z.infer<typeof QuestionSourceSchema>;

const Text = z.string().trim().min(1, 'Must not be empty.');
/** A web address (http or https), e.g. where a reported question or persona came from (018). */
export const WebUrlSchema = z.url({ protocol: /^https?$/, message: 'Use a web address starting with http:// or https://.' });
const TextList = z.array(Text).default([]);

/** Adds an issue at `[...path, i, 'id']` for every item whose id appeared earlier in `items`. */
function addDuplicateIdIssues(items: readonly { id: string }[], path: PropertyKey[], ctx: z.RefinementCtx, seen = new Map<string, string>()) {
  items.forEach((item, i) => {
    const first = seen.get(item.id);
    if (first !== undefined) ctx.addIssue({ code: 'custom', path: [...path, i, 'id'], message: `Duplicate id "${item.id}" (first used at ${first}).` });
    else seen.set(item.id, [...path, i].join('.'));
  });
}

/** A calendar day, YYYY-MM-DD, that exists (e.g. not 2026-02-30). */
const isCalendarDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`)) && new Date(`${day}T00:00:00Z`).toISOString().startsWith(day);
export const CalendarDaySchema = z.string().refine(isCalendarDay, 'Use a date that exists, written like 2026-12-31.');

/** A cited source for a question (032): a book by title and author, or a web page with its address and the day it was read. */
export const ReferenceSchema = z.object({
  title: Text,
  author: Text.optional(),
  publisher: Text.optional(),
  year: z.number().int().min(1900, 'Use a year from 1900 to 2100.').max(2100, 'Use a year from 1900 to 2100.').optional(),
  url: WebUrlSchema.optional(),
  accessed: CalendarDaySchema.optional(),
});
export type Reference = z.infer<typeof ReferenceSchema>;

const TrackListSchema = z
  .array(TrackSchema)
  .min(1, 'List at least one track: em, ic.')
  .refine((tracks) => new Set(tracks).size === tracks.length, 'List each track once.')
  .default(['em', 'ic']);

export const QuestionFrontMatterSchema = z.object({
  id: EntityIdSchema.optional(),
  title: Text.optional(),
  category: EntityIdSchema,
  subcategory: EntityIdSchema,
  tracks: TrackListSchema,
  levels: z.array(LevelIdSchema).default([]),
  difficulty: DifficultySchema.optional(),
  tags: TextList,
  follow_ups: TextList,
  signals: TextList,
  /** Why interviewers ask this question (032). */
  why_asked: Text.optional(),
  /** Common ways answers go wrong (032). */
  pitfalls: TextList,
  /** Where the question and its guidance come from (032). */
  references: z.array(ReferenceSchema).default([]),
  rubric: EntityIdSchema.optional(),
  source: QuestionSourceSchema.optional(),
  /** false for questions reported by candidates and collected by research (018). */
  verified: z.boolean().optional(),
  /** Where a reported question was found (018). */
  source_url: WebUrlSchema.optional(),
  starter_code: z.string().optional(),
  tests: z.array(z.object({ input: z.string(), expected: z.string() })).optional(),
  /** A coding problem the runner can test (021, D-351). */
  coding: CodingProblemSchema.optional(),
});
export type QuestionFrontMatter = z.infer<typeof QuestionFrontMatterSchema>;

/** Words that suggest a category or subcategory, used to guess one for imported questions (D-056). */
const Keywords = z.array(Text).optional();

export const SubcategorySchema = z.object({ id: EntityIdSchema, name: Text, keywords: Keywords });
export const CategorySchema = z.object({
  id: EntityIdSchema,
  name: Text,
  description: Text.optional(),
  keywords: Keywords,
  /** Words naming this type in a role's round names (011, D-153). */
  rounds: Keywords,
  subcategories: z.array(SubcategorySchema).default([]),
});
export type Category = z.infer<typeof CategorySchema>;

export const TaxonomyFileSchema = z
  .object({ categories: z.array(CategorySchema) })
  .superRefine((taxonomy, ctx) => {
    addDuplicateIdIssues(taxonomy.categories, ['categories'], ctx);
    taxonomy.categories.forEach((c, i) => addDuplicateIdIssues(c.subcategories, ['categories', i, 'subcategories'], ctx));
  });
export type Taxonomy = z.infer<typeof TaxonomyFileSchema>;

export const LevelSchema = z.object({ id: LevelIdSchema, name: Text, summary: Text });
export type Level = z.infer<typeof LevelSchema>;
/** One round of a track's standard full loop (023, D-378); unknown types and personas are handled where the loop is used. */
export const StandardLoopRoundSchema = z.object({ name: Text.max(80, 'Use at most 80 characters.'), type: EntityIdSchema, persona: EntityIdSchema.optional() });
export type StandardLoopRound = z.infer<typeof StandardLoopRoundSchema>;
export const TrackDefinitionSchema = z.object({
  name: Text,
  levels: z.array(LevelSchema).min(1, 'List at least one level.'),
  loop: z.array(StandardLoopRoundSchema).min(1, 'List at least one round.').max(8, 'List at most 8 rounds.').optional(),
});

export const ScaleFileSchema = z
  .object({ tracks: z.object({ em: TrackDefinitionSchema, ic: TrackDefinitionSchema }) })
  .superRefine((scale, ctx) => {
    const seen = new Map<string, string>();
    for (const track of Tracks) addDuplicateIdIssues(scale.tracks[track].levels, ['tracks', track, 'levels'], ctx, seen);
  });
export type Scale = z.infer<typeof ScaleFileSchema>;

export const RubricDimensionSchema = z.object({
  id: EntityIdSchema,
  name: Text,
  description: Text,
  expectations: z.record(LevelIdSchema, Text).optional(),
  /** What a strong answer visibly does (007). */
  signals: TextList,
});

export const RubricFileSchema = z
  .object({
    id: EntityIdSchema.optional(),
    name: Text,
    description: Text.optional(),
    categories: z.array(EntityIdSchema).min(1, 'List at least one category this rubric grades.'),
    /** The tracks this rubric serves; missing means both (007, D-095). */
    tracks: z.array(TrackSchema).optional(),
    dimensions: z.array(RubricDimensionSchema).min(1, 'List at least one dimension.'),
  })
  .superRefine((rubric, ctx) => addDuplicateIdIssues(rubric.dimensions, ['dimensions'], ctx));
export type RubricFile = z.infer<typeof RubricFileSchema>;

export const PersonaKinds = ['interviewer', 'coach'] as const;
export const PushbackLevels = ['low', 'medium', 'high'] as const;
export const PersonaFrontMatterSchema = z.object({
  id: EntityIdSchema.optional(),
  name: Text,
  kind: z.enum(PersonaKinds),
  pushback: z.enum(PushbackLevels).default('medium'),
  voice: Text.optional(),
  /** Words naming this interviewer in a role's round names (011, D-163). */
  rounds: Keywords,
  /** A persona built from company research (018): the role it belongs to and its sources. */
  source: z.enum(['research']).optional(),
  role: EntityIdSchema.optional(),
  sources: z.array(WebUrlSchema).optional(),
  /** How this interviewer makes small talk (028): one line. */
  small_talk: Text.optional(),
});
export type PersonaFrontMatter = z.infer<typeof PersonaFrontMatterSchema>;

/** Filter fields shared by the question list query and saved-filter collections. */
export const QuestionFilterSchema = z.object({
  category: z.string().optional(),
  subcategory: z.string().optional(),
  track: TrackSchema.optional(),
  level: z.string().optional(),
  tag: z.string().optional(),
  difficulty: DifficultySchema.optional(),
  source: QuestionSourceSchema.optional(),
  q: z.string().optional(),
});
export type QuestionFilter = z.infer<typeof QuestionFilterSchema>;

export const CollectionKinds = ['hand', 'coach', 'import', 'smart'] as const;
export const CollectionFileSchema = z
  .object({
    id: EntityIdSchema.optional(),
    name: Text,
    description: Text.optional(),
    kind: z.enum(CollectionKinds).default('hand'),
    questions: z.array(EntityIdSchema).optional(),
    filter: QuestionFilterSchema.optional(),
  })
  .superRefine((c, ctx) => {
    if (c.questions && c.filter) ctx.addIssue({ code: 'custom', path: ['filter'], message: 'Use either questions or filter, not both.' });
    if (!c.questions && !c.filter) ctx.addIssue({ code: 'custom', path: ['questions'], message: 'Add questions (a list of question ids) or a filter.' });
  });
export type CollectionFile = z.infer<typeof CollectionFileSchema>;
