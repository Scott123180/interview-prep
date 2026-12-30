import { z } from 'zod';
import { EntityIdSchema } from './content.ts';
import { PlanKindSchema, WeekdaySchema } from './plan.ts';
import { AiUsedSchema, TurnFailureSchema } from './practiceApi.ts';
import { CoachPreviewSchema } from './replan.ts';
import { FileIssueSchema } from './rolesApi.ts';

/** Coach chat (specs/015-coach-chat/data-model.md): modes, sources, proposals, conversation files and API views. */

export const COACH_MODES = ['ask', 'check-in', 'debrief', 'prep', 'offers'] as const;
export const CoachModeSchema = z.enum(COACH_MODES);
export type CoachMode = z.infer<typeof CoachModeSchema>;
export const COACH_MODE_LABELS: Readonly<Record<CoachMode, string>> = {
  ask: 'Ask anything',
  'check-in': 'Weekly check-in',
  debrief: 'Debrief a session',
  prep: 'Prep a question',
  offers: 'Offers and negotiation',
};

export const COACH_LIMITS = {
  /** Characters in a message you send (Message.text). */
  message: 4000,
  title: 120,
  summary: 200,
  changes: 12,
  reason: 200,
  /** Characters of context sent with one message (D-225). */
  context: 24_000,
  /** Characters of transcript replayed into a new conversation (D-230). */
  replay: 30_000,
  /** Days a check-in counts for Today's nudge (D-232). */
  checkInDays: 7,
} as const;

/** What the coach can see (data-model.md CoachSources). `roles: null` = off; a list = on with those roles. */
export const CoachSourcesSchema = z.object({
  plan: z.boolean(),
  roles: z.array(EntityIdSchema).nullable(),
  sessions: z.boolean(),
  inbox: z.boolean(),
  /** The story bank (019, D-309); absent in older conversation files, which means off. */
  stories: z.boolean().default(false),
  /** Offers and priorities (024, D-400); absent in older conversation files, which means off. */
  offers: z.boolean().optional(),
});
export type CoachSources = z.infer<typeof CoachSourcesSchema>;

/** Defaults per mode (D-220, D-309, D-400): inbox items are never on by default; the story bank is on for Ask and Check-in; offers only in their own mode. */
export function defaultSources(mode: CoachMode, roles: { activeRoles: readonly string[]; sessionRole?: string | null }): CoachSources {
  if (mode === 'offers') return { plan: false, roles: null, sessions: false, inbox: false, stories: false, offers: true };
  if (mode === 'prep') return { plan: false, roles: null, sessions: false, inbox: false, stories: false };
  if (mode === 'debrief') return { plan: true, roles: roles.sessionRole ? [roles.sessionRole] : null, sessions: true, inbox: false, stories: false };
  return { plan: true, roles: [...roles.activeRoles], sessions: true, inbox: false, stories: true };
}

export const sourcesOn = (s: CoachSources) => s.plan || s.sessions || s.inbox || s.stories || s.offers === true || (s.roles !== null && s.roles.length > 0);

export const CoachSubjectSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('session'), id: z.string().min(1) }),
  z.object({ kind: z.literal('question'), id: EntityIdSchema }),
  /** An offer, named by its role's slug (024). */
  z.object({ kind: z.literal('offer'), id: EntityIdSchema }),
]);
export type CoachSubject = z.infer<typeof CoachSubjectSchema>;

// ── The coach's plan-change block (research R3) ──

const ItemIdSchema = z.string().regex(/^i\d+$/, 'Use an item id like i12.');
const WeekNumberSchema = z.number().int().min(1, 'Use a week of the plan.');
const ReasonSchema = z.string().trim().max(COACH_LIMITS.reason).optional();

export const CoachChangeSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('drop'), item: ItemIdSchema, reason: ReasonSchema }),
  z.object({ op: z.literal('move'), item: ItemIdSchema, week: WeekNumberSchema, day: WeekdaySchema.optional(), reason: ReasonSchema }),
  z.object({
    op: z.literal('add'),
    week: WeekNumberSchema,
    title: z.string().trim().min(1).max(120).refine((t) => !t.includes('\n'), 'Keep it to one line.'),
    kind: PlanKindSchema,
    minutes: z.number().int().min(5, 'Use 5 to 240 minutes.').max(240, 'Use 5 to 240 minutes.'),
    layer: z.string().min(1),
    category: EntityIdSchema.optional(),
    day: WeekdaySchema.optional(),
    reason: ReasonSchema,
  }),
  z.object({ op: z.literal('hours'), week: WeekNumberSchema, hours: z.number().min(0).max(60).refine((h) => Number.isInteger(h * 2), 'Use whole or half hours.') }),
]);
export type CoachChange = z.infer<typeof CoachChangeSchema>;

export const CoachProposalBlockSchema = z.object({
  summary: z.string().trim().min(1).max(COACH_LIMITS.summary),
  changes: z.array(CoachChangeSchema).min(1, 'Propose at least one change.').max(COACH_LIMITS.changes, 'Propose at most 12 changes.'),
});
export type CoachProposalBlock = z.infer<typeof CoachProposalBlockSchema>;

// ── coach/<id>.md front matter (contracts/files.md) ──

const IsoSchema = z.iso.datetime({ message: 'Use an ISO date and time, like 2026-12-21T10:00:00.000Z.' });
export const PROPOSAL_STATES = ['pending', 'applied', 'dismissed', 'invalid'] as const;

export const ProposalEntrySchema = z.object({
  id: z.string().regex(/^c\d+$/, 'Use an id like c1.'),
  message: z.number().int().min(0),
  summary: z.string().min(1),
  changes: z.array(CoachChangeSchema).default([]),
  state: z.enum(PROPOSAL_STATES),
  problem: z.string().optional(),
  change: z.string().regex(/^p\d+$/, 'Use a plan change id like p7.').optional(),
  at: IsoSchema.optional(),
});
export type ProposalEntry = z.infer<typeof ProposalEntrySchema>;

export const CoachFrontMatterSchema = z.object({
  mode: CoachModeSchema,
  title: z.string().trim().min(1).max(COACH_LIMITS.title),
  created: IsoSchema,
  updated: IsoSchema,
  sources: CoachSourcesSchema,
  ai: AiUsedSchema,
  session: z.string().min(1).optional(),
  question: EntityIdSchema.optional(),
  /** The offer an Offers and negotiation conversation is about: its role's slug (024). */
  offer: EntityIdSchema.optional(),
  proposals: z.array(ProposalEntrySchema).default([]),
});
export type CoachFrontMatter = z.infer<typeof CoachFrontMatterSchema>;

/** One message of the transcript (data-model.md Message.who, .at, .text, .stopped). */
export const CoachMessageSchema = z.object({ who: z.enum(['you', 'coach']), at: z.string(), text: z.string(), stopped: z.boolean() });
export type CoachMessage = z.infer<typeof CoachMessageSchema>;

// ── API (contracts/api.md) ──

const MessageTextSchema = z.string().trim().min(1, 'Write a message first.').max(COACH_LIMITS.message, 'Keep a message to 4,000 characters.');

export const CoachStartSchema = z.object({ mode: CoachModeSchema, subject: CoachSubjectSchema.nullable(), sources: CoachSourcesSchema, message: MessageTextSchema });
export type CoachStart = z.infer<typeof CoachStartSchema>;
export const CoachSendSchema = z.object({ message: MessageTextSchema, sources: CoachSourcesSchema });
export type CoachSend = z.infer<typeof CoachSendSchema>;
export const CoachContextRequestSchema = z.object({ mode: CoachModeSchema, subject: CoachSubjectSchema.nullable(), sources: CoachSourcesSchema, conversation: z.string().optional() });
export type CoachContextRequest = z.infer<typeof CoachContextRequestSchema>;
export const CoachApplySchema = z.object({ basis: z.string().regex(/^[0-9a-f]{16}$/, 'Preview the change before applying it.') });

export const ConversationSummarySchema = z.object({
  id: z.string(),
  file: z.string(),
  mode: CoachModeSchema,
  title: z.string(),
  created: z.string(),
  updated: z.string(),
  issue: FileIssueSchema.nullable(),
});
export type ConversationSummary = z.infer<typeof ConversationSummarySchema>;

export const PROPOSAL_VIEW_STATES = ['pending', 'applied', 'undone', 'dismissed', 'invalid', 'no-plan'] as const;
export const ProposalViewSchema = z.object({
  id: z.string(),
  message: z.number().int(),
  summary: z.string(),
  state: z.enum(PROPOSAL_VIEW_STATES),
  problem: z.string().nullable(),
  warnings: z.array(z.string()),
  preview: CoachPreviewSchema.nullable(),
  change: z.string().nullable(),
});
export type ProposalView = z.infer<typeof ProposalViewSchema>;

export const SubjectViewSchema = z.object({ kind: z.enum(['session', 'question', 'offer']), id: z.string(), label: z.string(), missing: z.boolean() });
export type SubjectView = z.infer<typeof SubjectViewSchema>;

export const ConversationViewSchema = ConversationSummarySchema.extend({
  sources: CoachSourcesSchema,
  ai: AiUsedSchema,
  subject: SubjectViewSchema.nullable(),
  messages: z.array(CoachMessageSchema),
  proposals: z.array(ProposalViewSchema),
  busy: z.boolean(),
  failure: TurnFailureSchema.nullable(),
  canRetry: z.boolean(),
});
export type ConversationView = z.infer<typeof ConversationViewSchema>;

export const CoachHomeSchema = z.object({
  library: z.boolean(),
  coach: AiUsedSchema,
  hasPlan: z.boolean(),
  conversations: z.array(ConversationSummarySchema),
  roles: z.array(z.object({ slug: z.string(), name: z.string() })),
  /** Newest finished sessions; `role` is the slug of the role a session was for (debrief default, D-220). */
  sessions: z.array(z.object({ id: z.string(), label: z.string(), role: z.string().nullable().default(null) })),
  /** Open offers by role slug, for the subject line of a new Offers and negotiation conversation (024). */
  offers: z.array(z.object({ slug: z.string(), label: z.string() })).default([]),
});
export type CoachHome = z.infer<typeof CoachHomeSchema>;

export const CONTEXT_PARTS = ['subject', 'plan', 'roles', 'sessions', 'inbox', 'stories', 'offers'] as const;
export const ContextPartSchema = z.object({
  id: z.enum(CONTEXT_PARTS),
  label: z.string(),
  on: z.boolean(),
  available: z.boolean(),
  detail: z.string(),
  left: z.string().nullable(),
});
export type ContextPart = z.infer<typeof ContextPartSchema>;

export const ContextSummarySchema = z.object({
  parts: z.array(ContextPartSchema),
  line: z.string(),
  chars: z.number().int().min(0),
  unchanged: z.boolean(),
  text: z.string(),
  ai: AiUsedSchema,
});
export type ContextSummary = z.infer<typeof ContextSummarySchema>;

export const CoachEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('conversation'), conversation: ConversationViewSchema }),
  z.object({ type: z.literal('text'), text: z.string() }),
  z.object({ type: z.literal('done'), conversation: ConversationViewSchema }),
  z.object({ type: z.literal('failed'), failure: TurnFailureSchema, conversation: ConversationViewSchema }),
]);
export type CoachEvent = z.infer<typeof CoachEventSchema>;

export const CoachDeletedSchema = z.object({ deleted: z.string() });
export const CoachStoppedSchema = z.object({ stopped: z.boolean() });
