import { z } from 'zod';
import { EntityIdSchema, type Taxonomy, TrackSchema, type Track } from './content.ts';
import { REHEARSAL_LABELS } from './feedback.ts';
import { DaySchema, IsoSchema } from './roles.ts';

/** STAR stories (specs/019-story-bank/data-model.md, contracts/files.md). */

export const STORY_LIMITS = { title: 120, part: 4000, competencies: 20, roles: 10, metrics: 10, metric: 160, sourceRef: 200, pointText: 300, note: 300, points: 20, candidateCompetencies: 6 } as const;
export const STAR_PARTS = ['situation', 'task', 'action', 'result'] as const;
export type StarPart = (typeof STAR_PARTS)[number];
export const STAR_LABELS: Readonly<Record<StarPart, string>> = { situation: 'Situation', task: 'Task', action: 'Action', result: 'Result' };
export const STORY_SOURCES = ['manual', 'feedback', 'inbox', 'coach'] as const;
export const StorySourceSchema = z.enum(STORY_SOURCES);
export type StorySource = z.infer<typeof StorySourceSchema>;
/** Words in a two-minute telling at about 150 words a minute. */
export const STORY_TARGET_WORDS = 300;
export const STORY_TARGET_SECONDS = 120;
/** A story not told for this many days is stale (013's horizon). */
export const STALE_STORY_DAYS = 14;
/** The competency categories of the matrix, in order. */
export const STORY_CATEGORIES = ['behavioral', 'people-management'] as const;

const message = (max: number) => `Use at most ${max} characters.`;
const unique = <T extends z.ZodType<string>>(item: T, what: string, max: number) =>
  z
    .array(item)
    .max(max, `List at most ${max} ${what}.`)
    .refine((list) => new Set(list).size === list.length, `List each ${what.replace(/s$/, '')} once.`)
    .default([]);
const Part = z.string().max(STORY_LIMITS.part, message(STORY_LIMITS.part)).default('');
const Title = z.string().trim().min(1, 'Must not be empty.').max(STORY_LIMITS.title, message(STORY_LIMITS.title));
const Metrics = z
  .array(z.string().trim().max(STORY_LIMITS.metric, message(STORY_LIMITS.metric)))
  .transform((list) => list.filter((m) => m !== ''))
  .pipe(z.array(z.string()).max(STORY_LIMITS.metrics, `List at most ${STORY_LIMITS.metrics} metrics.`))
  .default([]);
const Strength = z.number().int('Use a whole number from 1 to 5.').min(1, 'Use 1 to 5.').max(5, 'Use 1 to 5.');

/** The front matter of `stories/<slug>.md`. Unknown keys are ignored here and kept by the writer. */
export const StoryFrontMatterSchema = z.object({
  title: Title,
  competencies: unique(EntityIdSchema, 'competencies', STORY_LIMITS.competencies),
  tracks: unique(TrackSchema, 'tracks', 2),
  roles: unique(EntityIdSchema, 'roles', STORY_LIMITS.roles),
  metrics: Metrics,
  strength: Strength.optional(),
  last_rehearsed: DaySchema.optional(),
  source: StorySourceSchema.default('manual'),
  source_ref: z.string().trim().min(1).max(STORY_LIMITS.sourceRef, message(STORY_LIMITS.sourceRef)).optional(),
  draft: z.boolean().optional(),
  created: IsoSchema.optional(),
  updated: IsoSchema.optional(),
});
export type StoryFrontMatter = z.infer<typeof StoryFrontMatterSchema>;

export interface StoryParts {
  notes: string;
  situation: string;
  task: string;
  action: string;
  result: string;
}

/** A story as the API and the pure functions see it. */
export const StorySchema = z.object({
  slug: z.string(),
  title: z.string(),
  notes: z.string(),
  situation: z.string(),
  task: z.string(),
  action: z.string(),
  result: z.string(),
  competencies: z.array(z.string()),
  tracks: z.array(TrackSchema),
  roles: z.array(z.string()),
  metrics: z.array(z.string()),
  strength: z.number().int().min(1).max(5).nullable(),
  lastRehearsed: z.string().nullable(),
  source: StorySourceSchema,
  sourceRef: z.string().nullable(),
  draft: z.boolean(),
  created: z.string().nullable(),
  updated: z.string().nullable(),
  file: z.string(),
});
export type Story = z.infer<typeof StorySchema>;

/** The editor's body (POST and PUT /api/stories). */
export const StoryInputFieldsSchema = z.object({
  title: Title,
  notes: Part,
  situation: Part,
  task: Part,
  action: Part,
  result: Part,
  competencies: unique(EntityIdSchema, 'competencies', STORY_LIMITS.competencies),
  tracks: unique(TrackSchema, 'tracks', 2),
  roles: unique(EntityIdSchema, 'roles', STORY_LIMITS.roles),
  metrics: Metrics,
  strength: Strength.nullable().default(null),
});
export const StoryInputSchema = StoryInputFieldsSchema.refine((s) => [s.notes, ...STAR_PARTS.map((p) => s[p])].some((t) => t.trim() !== ''), { message: 'Write at least one part of the story.', path: ['situation'] });
export type StoryInput = z.infer<typeof StoryInputSchema>;
export type StoryInputDraft = z.input<typeof StoryInputSchema>;
export type StoryInputFields = z.infer<typeof StoryInputFieldsSchema>;

export const StoryCreateSchema = z.object({ input: StoryInputSchema, source: StorySourceSchema.optional(), sourceRef: z.string().trim().min(1).max(STORY_LIMITS.sourceRef).optional() });
export type StoryCreate = z.infer<typeof StoryCreateSchema>;

// ── Body: four headed parts ──

const HEADING = /^##[ \t]+(situation|task|action|result)[ \t]*#*[ \t]*$/i;

/** The notes before the first part heading and the four parts (D-302). */
export function parseStoryBody(body: string): StoryParts {
  const parts: StoryParts = { notes: '', situation: '', task: '', action: '', result: '' };
  let current: keyof StoryParts = 'notes';
  const lines: Record<keyof StoryParts, string[]> = { notes: [], situation: [], task: [], action: [], result: [] };
  for (const line of body.split(/\r?\n/)) {
    const heading = HEADING.exec(line);
    if (heading) current = heading[1]!.toLowerCase() as StarPart;
    else lines[current].push(line);
  }
  for (const key of Object.keys(parts) as (keyof StoryParts)[]) parts[key] = lines[key].join('\n').trim();
  return parts;
}

/** The Markdown body: notes, then the four headed parts (empty parts keep their heading). */
export function renderStoryBody(parts: StoryParts): string {
  const sections = STAR_PARTS.map((p) => `## ${STAR_LABELS[p]}\n\n${parts[p].trim()}`.trimEnd());
  return [parts.notes.trim(), ...sections].filter((s) => s !== '').join('\n\n') + '\n';
}

/** A competency id for a company value's name: lowercase, accents stripped, hyphens. */
export function competencyId(name: string): string {
  return name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'value';
}

// ── Hint ──

export interface StoryHint {
  words: number;
  target: number;
  over: boolean;
  missing: StarPart[];
  quantified: boolean;
}

const wordsIn = (text: string) => text.match(/\S+/g)?.length ?? 0;
const hasDigit = (text: string) => /\d/.test(text);

type HintInput = Pick<StoryParts, StarPart> & { metrics: readonly string[] };

export const isQuantified = (s: HintInput) => s.metrics.some((m) => m.trim() !== '') || hasDigit(s.result);

/** The editor's length and clarity hint (FR-009). */
export function storyHint(s: HintInput): StoryHint {
  const words = STAR_PARTS.reduce((sum, p) => sum + wordsIn(s[p]), 0);
  return { words, target: STORY_TARGET_WORDS, over: words > STORY_TARGET_WORDS, missing: STAR_PARTS.filter((p) => s[p].trim() === ''), quantified: isQuantified(s) };
}

// ── Competencies and coverage (D-305) ──

export const COMPETENCY_GROUPS = ['behavioral', 'people-management', 'values'] as const;
export type CompetencyGroup = (typeof COMPETENCY_GROUPS)[number];
export const CompetencySchema = z.object({ id: z.string(), name: z.string(), group: z.enum(COMPETENCY_GROUPS), companies: z.array(z.string()) });
export type Competency = z.infer<typeof CompetencySchema>;

/** A role as the competency list needs it: active roles add their accepted values. */
export interface RoleValuesInput {
  slug: string;
  company: string;
  active: boolean;
  values: readonly { name: string }[];
}

function baseCompetencies(taxonomy: Pick<Taxonomy, 'categories'>): Competency[] {
  return STORY_CATEGORIES.flatMap((group) => (taxonomy.categories.find((c) => c.id === group)?.subcategories ?? []).map((s) => ({ id: s.id, name: s.name, group, companies: [] as string[] })));
}

/** Matrix columns: behavioral and people-management subcategories in taxonomy order, then active roles' values (FR-010). */
export function competenciesOf(taxonomy: Pick<Taxonomy, 'categories'>, roles: readonly RoleValuesInput[]): Competency[] {
  const list = baseCompetencies(taxonomy);
  const byId = new Map(list.map((c) => [c.id, c]));
  const active = roles.filter((r) => r.active).sort((a, b) => a.slug.localeCompare(b.slug));
  for (const role of active) {
    for (const value of role.values) {
      const id = competencyId(value.name);
      const existing = byId.get(id);
      if (existing) {
        if (!existing.companies.includes(role.company)) existing.companies.push(role.company);
        continue;
      }
      const added: Competency = { id, name: value.name, group: 'values', companies: [role.company] };
      byId.set(id, added);
      list.push(added);
    }
  }
  return list;
}

export type Fit = 'strong' | 'partial';
type FitInput = Pick<Story, 'competencies' | 'situation' | 'task' | 'action' | 'result' | 'metrics' | 'draft' | 'strength'>;

const complete = (s: FitInput) => STAR_PARTS.every((p) => s[p].trim() !== '');

/** Strong when tagged, complete, quantified, not a draft and rated 3+ or unrated; partial when only tagged. */
export function storyFit(story: FitInput, competency: string): Fit | null {
  if (!story.competencies.includes(competency)) return null;
  const strong = complete(story) && isQuantified(story) && !story.draft && (story.strength === null || story.strength >= 3);
  return strong ? 'strong' : 'partial';
}

export const COVERAGE_STATES = ['covered', 'weak', 'gap'] as const;
export type CoverageState = (typeof COVERAGE_STATES)[number];
export interface CoverageColumn {
  competency: Competency;
  count: number;
  strong: number;
  partial: number;
  state: CoverageState;
}
export interface Coverage {
  columns: CoverageColumn[];
  gaps: Competency[];
  weak: Competency[];
}

function columnOf(stories: readonly FitInput[], competency: Competency): CoverageColumn {
  const fits = stories.map((s) => storyFit(s, competency.id));
  const strong = fits.filter((f) => f === 'strong').length;
  const partial = fits.filter((f) => f === 'partial').length;
  const state: CoverageState = strong > 0 ? 'covered' : partial > 0 ? 'weak' : 'gap';
  return { competency, count: strong + partial, strong, partial, state };
}

/** The coverage matrix's columns, gaps and weak competencies; no AI, same answer for the same files (FR-011–FR-013). */
export function coverageOf(stories: readonly FitInput[], competencies: readonly Competency[]): Coverage {
  const columns = competencies.map((c) => columnOf(stories, c));
  return { columns, gaps: columns.filter((c) => c.state === 'gap').map((c) => c.competency), weak: columns.filter((c) => c.state === 'weak').map((c) => c.competency) };
}

// ── Stories that fit a question (FR-024) ──

export interface StoryFitView {
  slug: string;
  title: string;
  fit: Fit;
  lastRehearsed: string | null;
}

function fitForQuestion(story: Story, question: { subcategory: string; tags: readonly string[] }): Fit | null {
  const ids = [question.subcategory, ...question.tags];
  const fits = ids.map((id) => storyFit(story, id)).filter((f) => f !== null);
  if (fits.length === 0) return null;
  return fits.includes('strong') ? 'strong' : 'partial';
}

const byFit = (a: StoryFitView, b: StoryFitView) =>
  Number(a.fit === 'partial') - Number(b.fit === 'partial') || (b.lastRehearsed ?? '').localeCompare(a.lastRehearsed ?? '') || a.title.localeCompare(b.title);

/** Stories tagged with the question's subcategory or one of its tags; strong first, then newest rehearsed, then title. */
export function storiesThatFit(stories: readonly Story[], question: { subcategory: string; tags: readonly string[] }): StoryFitView[] {
  return stories
    .flatMap((s) => {
      const fit = fitForQuestion(s, question);
      return fit ? [{ slug: s.slug, title: s.title, fit, lastRehearsed: s.lastRehearsed }] : [];
    })
    .sort(byFit);
}

// ── Rehearsal key points (FR-020) ──

export type KeyPointLabel = (typeof REHEARSAL_LABELS)[number];
export interface KeyPoint {
  number: number;
  label: KeyPointLabel;
  text: string;
}

const cut = (text: string, max: number) => (text.length > max ? text.slice(0, max) : text);

/** The filled STAR parts, then each metric, numbered from 1. */
export function keyPointsOf(story: Pick<Story, StarPart | 'metrics'>): KeyPoint[] {
  const parts = STAR_PARTS.filter((p) => story[p].trim() !== '').map((p) => ({ label: STAR_LABELS[p] as KeyPointLabel, text: cut(story[p].trim(), STORY_LIMITS.pointText) }));
  const metrics = story.metrics.map((m) => ({ label: 'Metric' as const, text: cut(m, STORY_LIMITS.pointText) }));
  return [...parts, ...metrics].map((p, i) => ({ number: i + 1, ...p }));
}

// ── Prefill from a feedback report (D-304) ──

const LABEL_WORDS: Readonly<Record<string, StarPart>> = {
  situation: 'situation', context: 'situation', background: 'situation',
  task: 'task', goal: 'task', challenge: 'task', problem: 'task',
  action: 'action', actions: 'action', approach: 'action', what: 'action',
  result: 'result', results: 'result', outcome: 'result', impact: 'result', learning: 'result', learnings: 'result', lesson: 'result',
};

export interface ReportDraftInput {
  question: { title: string; outline: readonly { label: string; text: string }[]; answers: readonly string[] };
  /** The question's subcategory when it is a behavioral or people-management one; else null. */
  subcategory: string | null;
  track: Track | undefined;
  role: string | null;
}

const partOf = (label: string): StarPart | undefined => LABEL_WORDS[label.trim().toLowerCase().split(/[^a-z]+/)[0] ?? ''];

function partsFromOutline(outline: ReportDraftInput['question']['outline']): Record<StarPart, string[]> {
  const parts: Record<StarPart, string[]> = { situation: [], task: [], action: [], result: [] };
  const extra: string[] = [];
  for (const point of outline) {
    const part = partOf(point.label);
    if (part) parts[part].push(point.text.trim());
    else extra.push(`${point.label.trim()}: ${point.text.trim()}`);
  }
  parts.action.push(...extra);
  return parts;
}

/** The editor's prefill from one graded question: its outline mapped to STAR, competency, track and role. */
export function draftFromReport(input: ReportDraftInput): StoryInputFields {
  const { question } = input;
  const parts = partsFromOutline(question.outline);
  if (question.outline.length === 0) parts.situation.push(question.answers.join('\n\n').trim());
  const joined = Object.fromEntries(STAR_PARTS.map((p) => [p, parts[p].join('\n\n')])) as Record<StarPart, string>;
  return {
    title: cut(question.title, STORY_LIMITS.title),
    notes: '',
    ...joined,
    competencies: input.subcategory ? [input.subcategory] : [],
    tracks: input.track ? [input.track] : [],
    roles: input.role ? [input.role] : [],
    metrics: [],
    strength: null,
  };
}
