import { z } from 'zod';
import { AnswerBySchema, SessionViewSchema } from './practiceApi.ts';
import { FileIssueSchema } from './rolesApi.ts';
import { CompetencySchema, StoryInputFieldsSchema, StorySchema, StorySourceSchema } from './stories.ts';

/** Story bank API objects (specs/019-story-bank/contracts/api.md). */

export const StoryRoleSchema = z.object({ slug: z.string(), name: z.string(), active: z.boolean() });
export type StoryRole = z.infer<typeof StoryRoleSchema>;

/** GET /api/stories */
export const StoryBankViewSchema = z.object({
  library: z.boolean(),
  stories: z.array(StorySchema),
  competencies: z.array(CompetencySchema),
  roles: z.array(StoryRoleSchema),
  issues: z.array(FileIssueSchema),
});
export type StoryBankView = z.infer<typeof StoryBankViewSchema>;

export const RehearsalStatsSchema = z.object({ count: z.number().int().min(0), lastScore: z.number().nullable(), lastSession: z.string().nullable() });
export type RehearsalStats = z.infer<typeof RehearsalStatsSchema>;

/** GET /api/stories/:slug and every story write. */
export const StoryViewSchema = z.object({
  story: StorySchema,
  rehearsals: RehearsalStatsSchema,
  competencies: z.array(CompetencySchema),
  roles: z.array(StoryRoleSchema),
});
export type StoryView = z.infer<typeof StoryViewSchema>;

/** GET /api/stories/draft?session=&question= */
export const StoryDraftSchema = z.object({
  input: StoryInputFieldsSchema,
  source: StorySourceSchema,
  sourceRef: z.string(),
  from: z.string(),
});
export type StoryDraft = z.infer<typeof StoryDraftSchema>;

/** GET /api/stories/fit?question= */
export const StoryFitListSchema = z.object({
  stories: z.array(z.object({ slug: z.string(), title: z.string(), fit: z.enum(['strong', 'partial']), lastRehearsed: z.string().nullable() })),
});
export type StoryFitList = z.infer<typeof StoryFitListSchema>;

export const StrengthRequestSchema = z.object({ strength: z.number().int().min(1, 'Use 1 to 5.').max(5, 'Use 1 to 5.') });
export const StoryDeletedSchema = z.object({ deleted: z.string() });

/** POST /api/stories/:slug/rehearse */
export const RehearseRequestSchema = z.object({ answerBy: AnswerBySchema.optional(), interviewerVoice: z.boolean().optional() });
export type RehearseRequest = z.infer<typeof RehearseRequestSchema>;
export const RehearseResultSchema = z.object({ session: SessionViewSchema, fallback: z.boolean(), competency: z.string().nullable() });
export type RehearseResult = z.infer<typeof RehearseResultSchema>;
