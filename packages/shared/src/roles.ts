import { z } from 'zod';
import { ENTITY_ID_PATTERN, LevelIdSchema, TrackSchema } from './content.ts';

/**
 * Role files (specs/009-roles-pipeline/contracts/files.md): `roles/<slug>/role.yaml` with the
 * content files' snake_case keys, and `roles/<slug>/timeline.jsonl`. Unknown keys are dropped.
 */

export const STAGES = ['researching', 'applied', 'screening', 'interviewing', 'offer', 'closed'] as const;
export const StageSchema = z.enum(STAGES);
export type Stage = z.infer<typeof StageSchema>;
export const STAGE_LABELS: Record<Stage, string> = {
  researching: 'Researching',
  applied: 'Applied',
  screening: 'Screening',
  interviewing: 'Interviewing',
  offer: 'Offer',
  closed: 'Closed',
};

export const CONFIDENCES = ['low', 'medium', 'high'] as const;
export const ConfidenceSchema = z.enum(CONFIDENCES);
export type Confidence = z.infer<typeof ConfidenceSchema>;

export const EVIDENCE_SOURCES = ['job_description', 'level_name', 'title', 'company_ladder'] as const;
export const EvidenceSourceSchema = z.enum(EVIDENCE_SOURCES);
export type EvidenceSource = z.infer<typeof EvidenceSourceSchema>;
export const EVIDENCE_SOURCE_LABELS: Record<EvidenceSource, string> = {
  job_description: 'Job description',
  level_name: 'Their level name',
  title: 'Title',
  company_ladder: "Company's ladder",
};

export const LEVEL_STATUSES = ['suggested', 'confirmed'] as const;
export const SET_BY = ['ai', 'you'] as const;
export const SetBySchema = z.enum(SET_BY);
export type SetBy = z.infer<typeof SetBySchema>;

/** Field limits (data-model.md Role). */
export const ROLE_LIMITS = {
  company: 120,
  title: 160,
  levelName: 40,
  short: 80,
  rationale: 400,
  evidence: 300,
  jobDescription: 50_000,
  notes: 10_000,
  lesson: 200,
  note: 2_000,
  rounds: 20,
  contacts: 30,
  links: 20,
} as const;

const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const DaySchema = z.string().regex(DAY, 'Use a date like 2026-12-21.');
export const IsoSchema = z.iso.datetime({ message: 'Use an ISO date and time, like 2026-12-21T10:00:00.000Z.' });
export const text = (max: number) => z.string().trim().min(1, 'Must not be empty.').max(max, `Use at most ${max} characters.`);
export const OneLineSchema = text(ROLE_LIMITS.lesson).refine((s) => !s.includes('\n'), 'Keep it to one line.');
export const UrlSchema = z.url({ protocol: /^https?$/, message: 'Use a web address starting with http:// or https://.' });
export const EmailSchema = z.email('Use an email address like name@example.com.');

export const EvidenceSchema = z.object({ source: EvidenceSourceSchema, text: text(ROLE_LIMITS.evidence) });
export type Evidence = z.infer<typeof EvidenceSchema>;
export const EvidenceListSchema = z.array(EvidenceSchema).min(1, 'Give at least one piece of evidence.').max(6, 'Give at most six pieces of evidence.');

const LevelSuggestionFileSchema = z.object({
  id: LevelIdSchema,
  confidence: ConfidenceSchema,
  rationale: text(ROLE_LIMITS.rationale),
  evidence: EvidenceListSchema,
  for_level_name: text(ROLE_LIMITS.levelName).optional(),
  at: IsoSchema,
});
export type LevelSuggestionFile = z.infer<typeof LevelSuggestionFileSchema>;

const LevelMappingFileSchema = z.object({
  id: LevelIdSchema,
  status: z.enum(LEVEL_STATUSES),
  set_by: SetBySchema,
  confidence: ConfidenceSchema.optional(),
  rationale: text(ROLE_LIMITS.rationale).optional(),
  evidence: z.array(EvidenceSchema).max(6).default([]),
  for_level_name: text(ROLE_LIMITS.levelName).optional(),
  at: IsoSchema,
  confirmed_at: IsoSchema.optional(),
});
export type LevelMappingFile = z.infer<typeof LevelMappingFileSchema>;

export const RoundSchema = z.object({ name: text(ROLE_LIMITS.short), date: DaySchema.optional(), done: z.boolean().default(false) });
export const ContactSchema = z.object({ name: text(ROLE_LIMITS.short), relation: text(ROLE_LIMITS.short).optional(), email: EmailSchema.optional() });
export const LinkSchema = z.object({ label: text(ROLE_LIMITS.short), url: UrlSchema });
export const NextSchema = z.object({ date: DaySchema, label: text(ROLE_LIMITS.short) });

export const RoleFileSchema = z.object({
  company: text(ROLE_LIMITS.company),
  title: text(ROLE_LIMITS.title),
  track: TrackSchema,
  level_name: text(ROLE_LIMITS.levelName).optional(),
  level: LevelMappingFileSchema.optional(),
  suggestion: LevelSuggestionFileSchema.optional(),
  stage: StageSchema.default('researching'),
  applied: DaySchema.optional(),
  next: NextSchema.optional(),
  rounds: z.array(RoundSchema).max(ROLE_LIMITS.rounds).default([]),
  contacts: z.array(ContactSchema).max(ROLE_LIMITS.contacts).default([]),
  links: z.array(LinkSchema).max(ROLE_LIMITS.links).default([]),
  job_description: text(ROLE_LIMITS.jobDescription).optional(),
  notes: text(ROLE_LIMITS.notes).optional(),
  lesson: OneLineSchema.optional(),
  archived: z.boolean().default(false),
  created: IsoSchema.optional(),
  updated: IsoSchema.optional(),
});
export type RoleFile = z.infer<typeof RoleFileSchema>;

/** The inbox item a change came from (feature 010), on any event. */
export const VIA_MAX = 160;
const event = { at: IsoSchema, via: z.string().trim().min(1).max(VIA_MAX).optional() };

/** One line of `timeline.jsonl`; the same shape is sent to the browser. */
export const TimelineEventSchema = z.discriminatedUnion('kind', [
  z.object({ ...event, kind: z.literal('created'), stage: StageSchema }),
  z.object({ ...event, kind: z.literal('stage'), from: StageSchema, to: StageSchema }),
  z.object({ ...event, kind: z.literal('note'), text: text(ROLE_LIMITS.note) }),
  z.object({ ...event, kind: z.literal('level-suggested'), level: LevelIdSchema, confidence: ConfidenceSchema }),
  z.object({ ...event, kind: z.literal('level-confirmed'), level: LevelIdSchema, by: SetBySchema }),
  z.object({ ...event, kind: z.literal('edited'), fields: z.array(z.string()) }),
  z.object({ ...event, kind: z.literal('archived') }),
  z.object({ ...event, kind: z.literal('restored') }),
  /** A change applied from the inbox with no event kind of its own (round, contact, level name). */
  z.object({ ...event, kind: z.literal('applied'), text: text(ROLE_LIMITS.note) }),
  /** An inbox change reverted by Undo. */
  z.object({ ...event, kind: z.literal('undone'), text: text(ROLE_LIMITS.note) }),
  /** A practice session for this role ended (011): the session id, the type's name and the round. */
  z.object({ ...event, kind: z.literal('practiced'), session: z.string().regex(ENTITY_ID_PATTERN), mock: text(ROLE_LIMITS.short), round: text(ROLE_LIMITS.short).optional() }),
]);
export type TimelineEvent = z.infer<typeof TimelineEventSchema>;
export type TimelineEventKind = TimelineEvent['kind'];
