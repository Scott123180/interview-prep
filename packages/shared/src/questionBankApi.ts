import { z } from 'zod';
import { CollectionKinds, DifficultySchema, TrackSchema } from './content.ts';
import { OriginSchema } from './contentApi.ts';

/** Write-side API shapes for the question bank (specs/003-question-bank/data-model.md). */

/** The id of the computed "Never practiced" collection. File ids cannot contain ":" (D-046). */
export const NEVER_PRACTICED_ID = 'smart:never-practiced';

/**
 * POST /api/questions and PUT /api/questions/:id body. Types only: the content rules run on the
 * rendered file, exactly as when files load (research R2).
 */
export const QuestionDraftSchema = z.object({
  title: z.string().optional(),
  text: z.string(),
  category: z.string(),
  subcategory: z.string(),
  tracks: z.array(TrackSchema).default([]),
  levels: z.array(z.string()).default([]),
  difficulty: DifficultySchema.optional(),
  tags: z.array(z.string()).default([]),
  signals: z.array(z.string()).default([]),
  followUps: z.array(z.string()).default([]),
});
export type QuestionDraft = z.infer<typeof QuestionDraftSchema>;
export type QuestionDraftField = keyof QuestionDraft;

/** DELETE /api/questions/:id response. */
export const DeletedQuestionSchema = z.object({ id: z.string(), restored: z.enum(['built-in']).nullable() });
export type DeletedQuestion = z.infer<typeof DeletedQuestionSchema>;

export const CollectionSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  kind: z.enum(CollectionKinds),
  questionCount: z.number().int(),
  editable: z.boolean(),
  deletable: z.boolean(),
  origin: OriginSchema.optional(),
  path: z.string().optional(),
});
export type CollectionSummary = z.infer<typeof CollectionSummarySchema>;

/** GET /api/collections response. */
export const CollectionListSchema = z.object({ collections: z.array(CollectionSummarySchema) });
export type CollectionList = z.infer<typeof CollectionListSchema>;

const Name = z.string().trim().min(1, 'Give the collection a name.');

/** POST /api/collections body. */
export const CreateCollectionRequestSchema = z.object({ name: Name });
export type CreateCollectionRequest = z.infer<typeof CreateCollectionRequestSchema>;

/** PATCH /api/collections/:id body: rename, add question ids, remove question ids. */
export const UpdateCollectionRequestSchema = z
  .object({ name: Name.optional(), add: z.array(z.string()).optional(), remove: z.array(z.string()).optional() })
  .refine((body) => body.name !== undefined || body.add !== undefined || body.remove !== undefined, 'Send a new name, questions to add or questions to remove.');
export type UpdateCollectionRequest = z.infer<typeof UpdateCollectionRequestSchema>;

/** DELETE /api/collections/:id response. */
export const DeletedCollectionSchema = z.object({ id: z.string() });
