import { z } from 'zod';
import { QuestionDraftSchema, CollectionSummarySchema } from './questionBankApi.ts';
import { AiUsedSchema } from './practiceApi.ts';

/** Import API shapes (specs/004-question-import/data-model.md). */

export const IMPORT_LIMITS = {
  maxFileBytes: 1_000_000,
  maxBatchBytes: 5_000_000,
  maxFiles: 200,
  maxQuestions: 1000,
  maxSourceLabel: 80,
} as const;

/** The file extensions an import reads. */
export const IMPORT_EXTENSIONS = ['.md', '.yaml', '.yml', '.json', '.csv'] as const;

/** One chosen file. `path` is a label (relative path in the chosen folder), never a path on disk. */
export const ImportFileSchema = z.object({
  path: z.string().min(1).max(500),
  size: z.number().int().nonnegative(),
  text: z.string().optional(),
});
export type ImportFile = z.infer<typeof ImportFileSchema>;

/** POST /api/import/preview body. */
export const PreviewRequestSchema = z.object({ files: z.array(ImportFileSchema).min(1).max(IMPORT_LIMITS.maxFiles) });
export type PreviewRequest = z.infer<typeof PreviewRequestSchema>;

/** A question read from a file: a QuestionDraft whose category may still be missing, plus a preferred id. */
export const ImportDraftSchema = QuestionDraftSchema.extend({
  category: z.string().optional(),
  subcategory: z.string().optional(),
  id: z.string().optional(),
});
export type ImportDraft = z.infer<typeof ImportDraftSchema>;

export const ImportRowStatuses = ['new', 'duplicate', 'needs-category', 'error', 'skipped'] as const;
export type ImportRowStatus = (typeof ImportRowStatuses)[number];

export const DuplicateOfSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('question'), id: z.string(), title: z.string() }),
  z.object({ kind: z.literal('row'), key: z.string(), label: z.string() }),
]);
export type DuplicateOf = z.infer<typeof DuplicateOfSchema>;

export const ImportProblemSchema = z.object({ field: z.string().optional(), message: z.string() });
export type ImportProblem = z.infer<typeof ImportProblemSchema>;

/** One question found, or one problem, in a preview. */
export const ImportRowSchema = z.object({
  key: z.string(),
  file: z.string(),
  location: z.string().optional(),
  status: z.enum(ImportRowStatuses),
  draft: ImportDraftSchema.optional(),
  guess: z.enum(['file', 'keywords', 'none']).optional(),
  note: z.string().optional(),
  duplicateOf: DuplicateOfSchema.optional(),
  errors: z.array(ImportProblemSchema),
});
export type ImportRow = z.infer<typeof ImportRowSchema>;

/** POST /api/import/preview response. */
export const PreviewResponseSchema = z.object({
  rows: z.array(ImportRowSchema),
  fileCount: z.number().int(),
  questionCount: z.number().int(),
});
export type PreviewResponse = z.infer<typeof PreviewResponseSchema>;

/** A reviewed question to write: category and subcategory chosen. */
export const ConfirmItemSchema = z.object({ draft: ImportDraftSchema.extend({ category: z.string(), subcategory: z.string() }) });
export type ConfirmItem = z.infer<typeof ConfirmItemSchema>;

/** POST /api/import body. */
export const ConfirmRequestSchema = z.object({
  source: z.string(),
  items: z.array(ConfirmItemSchema).min(1).max(IMPORT_LIMITS.maxQuestions),
});
export type ConfirmRequest = z.infer<typeof ConfirmRequestSchema>;

/** POST /api/import response. */
export const ImportResultSchema = z.object({
  collection: CollectionSummarySchema,
  questions: z.array(z.object({ id: z.string(), title: z.string(), path: z.string() })),
  folders: z.array(z.string()),
});
export type ImportResult = z.infer<typeof ImportResultSchema>;

/** POST /api/import/paste body (010): text the AI pulls questions out of. */
export const PasteRequestSchema = z.object({
  text: z.string().trim().min(1, 'Paste some text first.').max(200_000, 'Paste at most 200,000 characters.'),
});
export type PasteRequest = z.infer<typeof PasteRequestSchema>;

/** POST /api/import/paste response: review rows, questions left out for quotes not in the text, the AI used. */
export const PastePreviewSchema = z.object({
  preview: PreviewResponseSchema,
  dropped: z.number().int().min(0),
  ai: AiUsedSchema,
});
export type PastePreview = z.infer<typeof PastePreviewSchema>;

/** GET /api/import/paste (010): where Find questions sends the text, named next to the paste box. */
export const PasteInfoSchema = z.object({ extraction: AiUsedSchema });
export type PasteInfo = z.infer<typeof PasteInfoSchema>;
