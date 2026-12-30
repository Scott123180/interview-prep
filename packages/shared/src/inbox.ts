import { z } from 'zod';
import { ENTITY_ID_PATTERN, TrackSchema } from './content.ts';
import { AiUsedSchema } from './practiceApi.ts';
import { DaySchema, EmailSchema, IsoSchema, ROLE_LIMITS, StageSchema, text } from './roles.ts';
import { OfferTermsSchema } from './offers.ts';
import { STORY_LIMITS } from './stories.ts';

/**
 * Inbox items, suggestions and the extraction answer (specs/010-context-inbox/data-model.md).
 * Kind fields are camelCase in the API, the AI answer and edit bodies; item files store them
 * with snake_case keys (D-137) and leave out null values.
 */

export const INBOX_LIMITS = {
  textChars: 200_000,
  fileBytes: 1_000_000,
  title: 120,
  quote: 1_000,
  summary: 300,
  questions: 50,
  pastedQuestions: 200,
  suggestions: 30,
  question: 2_000,
  tags: 10,
  fileName: 255,
} as const;

/** The file types the inbox reads (D-134). */
export const INBOX_EXTENSIONS = ['.txt', '.md', '.eml', '.pdf'] as const;

export const ITEM_SOURCES = ['paste', 'drop', 'watch'] as const;
export type ItemSource = (typeof ITEM_SOURCES)[number];
export const ITEM_STATUSES = ['new', 'processed', 'dismissed'] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];
export const SUGGESTION_STATES = ['pending', 'applied', 'dismissed', 'imported'] as const;
export type SuggestionState = (typeof SUGGESTION_STATES)[number];
export const SUGGESTION_KINDS = ['new-role', 'stage', 'round', 'contact', 'level-name', 'questions', 'note', 'story-candidate', 'offer'] as const;
export const SuggestionKindSchema = z.enum(SUGGESTION_KINDS);
export type SuggestionKind = (typeof SUGGESTION_KINDS)[number];
/** Kinds that change the role the item is about. */
export const ROLE_KINDS = ['stage', 'round', 'contact', 'level-name', 'note'] as const satisfies readonly SuggestionKind[];
export type RoleKind = (typeof ROLE_KINDS)[number];
export const isRoleKind = (kind: SuggestionKind): kind is RoleKind => (ROLE_KINDS as readonly string[]).includes(kind);
/** Kinds that apply only once the item has a role: the role kinds and offer terms (024). */
export const needsItemRole = (kind: SuggestionKind): boolean => isRoleKind(kind) || kind === 'offer';

export const QuoteSchema = text(INBOX_LIMITS.quote);

export const QuestionFoundSchema = z.object({
  text: text(INBOX_LIMITS.question),
  quote: QuoteSchema,
  category: z.string().nullable(),
  subcategory: z.string().nullable(),
  tags: z.array(z.string().trim().min(1).max(40)).max(INBOX_LIMITS.tags),
});
export type QuestionFound = z.infer<typeof QuestionFoundSchema>;

/** The fields of each kind, checked like the role form (data-model.md kind fields). */
export const KIND_FIELDS = {
  'new-role': z.object({
    company: text(ROLE_LIMITS.company),
    title: text(ROLE_LIMITS.title),
    track: TrackSchema,
    levelName: text(ROLE_LIMITS.levelName).nullable(),
    jobDescription: z.boolean(),
  }),
  stage: z.object({ stage: StageSchema }),
  round: z.object({ name: text(ROLE_LIMITS.short), date: DaySchema.nullable() }),
  contact: z.object({ name: text(ROLE_LIMITS.short), relation: text(ROLE_LIMITS.short).nullable(), email: EmailSchema.nullable() }),
  'level-name': z.object({ levelName: text(ROLE_LIMITS.levelName) }),
  questions: z.object({ questions: z.array(QuestionFoundSchema).min(1).max(INBOX_LIMITS.questions) }),
  note: z.object({ text: text(ROLE_LIMITS.note) }),
  /** A story draft from a personal document (019); applied as a draft story file. */
  'story-candidate': z.object({
    title: text(STORY_LIMITS.title),
    situation: text(STORY_LIMITS.part).nullable(),
    task: text(STORY_LIMITS.part).nullable(),
    action: text(STORY_LIMITS.part).nullable(),
    result: text(STORY_LIMITS.part).nullable(),
    competencies: z.preprocess((v) => v ?? [], z.array(z.string().trim().min(1).max(60)).max(STORY_LIMITS.candidateCompetencies)),
  }),
  /** Offer terms from an offer letter (024); applied to the role's offer file. */
  offer: OfferTermsSchema,
} as const;
export type KindFields<K extends SuggestionKind> = z.infer<(typeof KIND_FIELDS)[K]>;

const base = { quote: QuoteSchema };
const NewRoleAnswer = z.object({ kind: z.literal('new-role'), ...base, ...KIND_FIELDS['new-role'].shape });
const StageAnswer = z.object({ kind: z.literal('stage'), ...base, ...KIND_FIELDS.stage.shape });
const RoundAnswer = z.object({ kind: z.literal('round'), ...base, ...KIND_FIELDS.round.shape });
const ContactAnswer = z.object({ kind: z.literal('contact'), ...base, ...KIND_FIELDS.contact.shape });
const LevelNameAnswer = z.object({ kind: z.literal('level-name'), ...base, ...KIND_FIELDS['level-name'].shape });
const QuestionsAnswer = z.object({ kind: z.literal('questions'), ...base, ...KIND_FIELDS.questions.shape });
const NoteAnswer = z.object({ kind: z.literal('note'), ...base, ...KIND_FIELDS.note.shape });
const StoryAnswer = z.object({ kind: z.literal('story-candidate'), ...base, ...KIND_FIELDS['story-candidate'].shape });
const OfferAnswer = z.object({ kind: z.literal('offer'), ...base, ...KIND_FIELDS.offer.shape });

/** One suggestion as the AI gives it: a union by kind, nullable fields given as null (research R3). */
export const AiSuggestionSchema = z.union([NewRoleAnswer, StageAnswer, RoundAnswer, ContactAnswer, LevelNameAnswer, QuestionsAnswer, NoteAnswer, StoryAnswer, OfferAnswer]);
export type AiSuggestion = z.infer<typeof AiSuggestionSchema>;

/**
 * The extraction job's answer for one inbox item. A suggestion that breaks its limits becomes
 * null instead of failing the whole answer (M3 gate, D-151 waiver lifted); checkAnswer drops and
 * counts it.
 */
export const ExtractionAnswerSchema = z.object({
  summary: text(INBOX_LIMITS.summary),
  role: z.object({ slug: z.string(), quote: QuoteSchema }).nullable(),
  suggestions: z.array(AiSuggestionSchema.nullable().catch(null)).max(INBOX_LIMITS.suggestions),
});
export type ExtractionAnswer = z.infer<typeof ExtractionAnswerSchema>;

/** The extraction job's answer for pasted text in Import (D-145). */
export const PastedQuestionsAnswerSchema = z.object({ questions: z.array(QuestionFoundSchema).max(INBOX_LIMITS.pastedQuestions) });
export type PastedQuestionsAnswer = z.infer<typeof PastedQuestionsAnswerSchema>;

const stateShape = {
  id: z.string().regex(/^s\d+$/, 'Use an id like s1.'),
  state: z.enum(SUGGESTION_STATES),
  change: z.string().nullable(),
  collection: z.string().nullable(),
};

/** A stored suggestion: the AI's (or the person's edited) fields plus its state. */
export const SuggestionSchema = z.discriminatedUnion('kind', [
  NewRoleAnswer.extend(stateShape),
  StageAnswer.extend(stateShape),
  RoundAnswer.extend(stateShape),
  ContactAnswer.extend(stateShape),
  LevelNameAnswer.extend(stateShape),
  QuestionsAnswer.extend(stateShape),
  NoteAnswer.extend(stateShape),
  StoryAnswer.extend(stateShape),
  OfferAnswer.extend(stateShape),
]);
export type Suggestion = z.infer<typeof SuggestionSchema>;

const camel = (key: string) => key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
const snake = (key: string) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Top-level keys in snake_case, null values left out (file side). */
export const snakeKeys = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null).map(([k, v]) => [snake(k), v]));
/** Top-level keys in camelCase (API side). */
export const camelKeys = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [camel(k), v]));

/** A file suggestion read for the API schema: camelCase keys, absent nullable fields as null. */
function fromFileSuggestion(value: unknown): unknown {
  if (!isRecord(value)) return value;
  const o = camelKeys(value);
  const fields = KIND_FIELDS[o.kind as SuggestionKind] as z.ZodObject | undefined;
  const nullable = ['change', 'collection', ...Object.keys(fields?.shape ?? {})];
  for (const key of nullable) if (o[key] === undefined) o[key] = null;
  if (Array.isArray(o.questions)) o.questions = o.questions.map((q) => (isRecord(q) ? { category: null, subcategory: null, tags: [], ...q } : q));
  return o;
}

export const ExtractionInfoSchema = z.object({
  at: IsoSchema,
  ai: AiUsedSchema,
  summary: z.string().max(INBOX_LIMITS.summary).default(''),
  dropped: z.number().int().min(0).default(0),
});
export type ExtractionInfo = z.infer<typeof ExtractionInfoSchema>;

/** The front matter of `inbox/<id>.md` (contracts/files.md); suggestions come out camelCase. */
export const ItemFileSchema = z.object({
  title: text(INBOX_LIMITS.title),
  source: z.enum(ITEM_SOURCES),
  file_name: text(INBOX_LIMITS.fileName).optional(),
  received: IsoSchema,
  status: z.enum(ITEM_STATUSES).default('new'),
  role: z.string().regex(ENTITY_ID_PATTERN, 'Use a role folder name.').optional(),
  role_quote: QuoteSchema.optional(),
  extraction: ExtractionInfoSchema.optional(),
  suggestions: z.array(z.preprocess(fromFileSuggestion, SuggestionSchema)).default([]),
});
export type ItemFile = z.infer<typeof ItemFileSchema>;
