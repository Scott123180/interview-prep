import { z } from 'zod';
import { LevelIdSchema, TrackSchema } from './content.ts';
import { AiUsedSchema } from './practiceApi.ts';
import { RoleThemesSchema } from './roleThemes.ts';
import {
  CompanyValueSchema,
  ConfidenceSchema,
  DaySchema,
  EmailSchema,
  EvidenceListSchema,
  EvidenceSchema,
  LEVEL_STATUSES,
  OneLineSchema,
  ROLE_LIMITS,
  SetBySchema,
  StageSchema,
  text,
  TimelineEventSchema,
  UrlSchema,
} from './roles.ts';

/** Roles API objects (specs/009-roles-pipeline/data-model.md, contracts/api.md), camelCase. */

export const LevelSuggestionSchema = z.object({
  id: z.string(),
  confidence: ConfidenceSchema,
  rationale: z.string(),
  evidence: z.array(EvidenceSchema),
  forLevelName: z.string().nullable(),
  at: z.string(),
});
export type LevelSuggestion = z.infer<typeof LevelSuggestionSchema>;

export const LevelMappingSchema = z.object({
  id: z.string(),
  status: z.enum(LEVEL_STATUSES),
  setBy: SetBySchema,
  confidence: ConfidenceSchema.nullable(),
  rationale: z.string().nullable(),
  evidence: z.array(EvidenceSchema),
  forLevelName: z.string().nullable(),
  at: z.string(),
  confirmedAt: z.string().nullable(),
});
export type LevelMapping = z.infer<typeof LevelMappingSchema>;

const RoundViewSchema = z.object({ name: z.string(), date: z.string().nullable(), done: z.boolean() });
const ContactViewSchema = z.object({ name: z.string(), relation: z.string().nullable(), email: z.string().nullable() });
const LinkViewSchema = z.object({ label: z.string(), url: z.string() });
const NextViewSchema = z.object({ date: z.string(), label: z.string() });

export const RoleSchema = z.object({
  slug: z.string(),
  company: z.string(),
  title: z.string(),
  track: TrackSchema,
  levelName: z.string().nullable(),
  level: LevelMappingSchema.nullable(),
  suggestion: LevelSuggestionSchema.nullable(),
  stage: StageSchema,
  applied: z.string().nullable(),
  next: NextViewSchema.nullable(),
  rounds: z.array(RoundViewSchema),
  contacts: z.array(ContactViewSchema),
  links: z.array(LinkViewSchema),
  /** Company values accepted from research (018). */
  values: z.array(CompanyValueSchema),
  jobDescription: z.string().nullable(),
  notes: z.string().nullable(),
  lesson: z.string().nullable(),
  archived: z.boolean(),
  created: z.string().nullable(),
  updated: z.string().nullable(),
});
export type Role = z.infer<typeof RoleSchema>;
export type RoleRound = Role['rounds'][number];
export type RoleContact = Role['contacts'][number];
export type RoleLink = Role['links'][number];

/** An optional form value: empty or blank strings mean "not given". */
const blank = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), schema.optional());

export const RoleInputSchema = z.object({
  company: text(ROLE_LIMITS.company),
  title: text(ROLE_LIMITS.title),
  track: TrackSchema,
  levelName: blank(text(ROLE_LIMITS.levelName)),
  stage: blank(StageSchema),
  applied: blank(DaySchema),
  next: blank(z.object({ date: DaySchema, label: text(ROLE_LIMITS.short) })),
  rounds: blank(z.array(z.object({ name: text(ROLE_LIMITS.short), date: blank(DaySchema), done: z.boolean().default(false) })).max(ROLE_LIMITS.rounds)),
  contacts: blank(z.array(z.object({ name: text(ROLE_LIMITS.short), relation: blank(text(ROLE_LIMITS.short)), email: blank(EmailSchema) })).max(ROLE_LIMITS.contacts)),
  links: blank(z.array(z.object({ label: text(ROLE_LIMITS.short), url: UrlSchema })).max(ROLE_LIMITS.links)),
  jobDescription: blank(text(ROLE_LIMITS.jobDescription)),
  notes: blank(text(ROLE_LIMITS.notes)),
  lesson: blank(OneLineSchema),
});
export type RoleInput = z.infer<typeof RoleInputSchema>;

export const RoleSummarySchema = z.object({
  slug: z.string(),
  company: z.string(),
  title: z.string(),
  track: TrackSchema,
  stage: StageSchema,
  levelName: z.string().nullable(),
  /** `name` is null when the stored id is not on the current scale. */
  level: z.object({ id: z.string(), name: z.string().nullable(), status: z.enum(LEVEL_STATUSES) }).nullable(),
  /** A newer AI suggestion waits beside a confirmed level. */
  pending: z.boolean(),
  next: NextViewSchema.nullable(),
  lesson: z.string().nullable(),
  archived: z.boolean(),
});
export type RoleSummary = z.infer<typeof RoleSummarySchema>;

export const FileIssueSchema = z.object({ file: z.string(), field: z.string(), message: z.string() });
export type FileIssue = z.infer<typeof FileIssueSchema>;

export const RoleListSchema = z.object({ roles: z.array(RoleSummarySchema), issues: z.array(FileIssueSchema), library: z.boolean() });
export type RoleList = z.infer<typeof RoleListSchema>;

export const ScaleTrackSchema = z.object({
  id: TrackSchema,
  name: z.string(),
  levels: z.array(z.object({ id: z.string(), name: z.string(), summary: z.string() })),
});
export type ScaleTrack = z.infer<typeof ScaleTrackSchema>;

export const RoleDetailSchema = z.object({
  role: RoleSchema,
  file: z.string(),
  timeline: z.array(TimelineEventSchema),
  timelineIssues: z.array(FileIssueSchema),
  track: ScaleTrackSchema,
  /** The next date: set by hand, else the earliest round not done from today (as on the board card). */
  next: NextViewSchema.nullable(),
  /** The pending candidate was made for another level name than the role has now. */
  stale: z.boolean(),
  /** Provider, model and effort of the calibration job, named on the Level card. */
  calibration: AiUsedSchema,
  /** Job description themes (011); null when there are none or the file cannot be read. */
  themes: RoleThemesSchema.nullable(),
  themesIssue: FileIssueSchema.nullable(),
  /** The job description changed (or was removed) since the themes were extracted. */
  themesStale: z.boolean(),
  /** Provider, model and effort of the extraction job, named on the Themes card. */
  extraction: AiUsedSchema,
});
export type RoleDetail = z.infer<typeof RoleDetailSchema>;

export const StageRequestSchema = z.object({ stage: StageSchema });
export const NoteRequestSchema = z.object({ text: text(ROLE_LIMITS.note) });
export const ArchivedRequestSchema = z.object({ archived: z.boolean() });
export const ConfirmLevelRequestSchema = z.object({ level: LevelIdSchema });

/** The calibration job's answer; `level` can only be one of the role track's level ids (D-126). */
export function calibrationAnswerSchema(levelIds: readonly [string, ...string[]]) {
  return z.object({
    level: z.enum(levelIds),
    confidence: ConfidenceSchema,
    rationale: text(ROLE_LIMITS.rationale),
    evidence: EvidenceListSchema,
  });
}
export type CalibrationAnswer = z.infer<ReturnType<typeof calibrationAnswerSchema>>;
