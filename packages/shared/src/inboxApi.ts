import { z } from 'zod';
import { PreviewResponseSchema } from './importApi.ts';
import { ExtractionInfoSchema, INBOX_LIMITS, ITEM_SOURCES, ITEM_STATUSES, SuggestionKindSchema, SuggestionSchema } from './inbox.ts';
import { AiUsedSchema } from './practiceApi.ts';
import { StageSchema } from './roles.ts';
import { FileIssueSchema } from './rolesApi.ts';

/** Inbox API objects (specs/010-context-inbox/data-model.md, contracts/api.md). */

export const InboxItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  source: z.enum(ITEM_SOURCES),
  fileName: z.string().nullable(),
  received: z.string(),
  status: z.enum(ITEM_STATUSES),
  role: z.string().nullable(),
  roleQuote: z.string().nullable(),
  extraction: ExtractionInfoSchema.nullable(),
  suggestions: z.array(SuggestionSchema),
  text: z.string(),
  file: z.string(),
});
export type InboxItem = z.infer<typeof InboxItemSchema>;

export const ChangeViewSchema = z.object({
  id: z.string(),
  at: z.string(),
  item: z.string(),
  itemTitle: z.string().nullable(),
  suggestion: z.string(),
  role: z.string(),
  roleName: z.string().nullable(),
  type: SuggestionKindSchema,
  summary: z.string(),
  undoneAt: z.string().nullable(),
});
export type ChangeView = z.infer<typeof ChangeViewSchema>;

export const InboxRoleSchema = z.object({ slug: z.string(), company: z.string(), title: z.string(), stage: StageSchema, archived: z.boolean() });
export type InboxRole = z.infer<typeof InboxRoleSchema>;

export const InboxViewSchema = z.object({
  library: z.boolean(),
  /** The watched folder (`<library>/inbox`), null without a library. */
  folder: z.string().nullable(),
  items: z.array(InboxItemSchema),
  issues: z.array(FileIssueSchema),
  changes: z.array(ChangeViewSchema),
  roles: z.array(InboxRoleSchema),
  /** Provider, model and effort of the extraction job, named next to Add and Extract (FR-013). */
  extraction: AiUsedSchema,
});
export type InboxView = z.infer<typeof InboxViewSchema>;

const PastedTextSchema = z
  .string()
  .trim()
  .min(1, 'Paste some text first.')
  .max(INBOX_LIMITS.textChars, `Paste at most ${INBOX_LIMITS.textChars.toLocaleString('en-US')} characters.`);

/** POST /api/inbox/items: pasted text, or a file's text (or base64 bytes for a PDF). */
export const AddItemRequestSchema = z
  .discriminatedUnion('kind', [
    z.object({ kind: z.literal('paste'), text: PastedTextSchema }),
    z.object({ kind: z.literal('file'), name: z.string().trim().min(1).max(INBOX_LIMITS.fileName), text: z.string().optional(), base64: z.string().optional() }),
  ])
  .refine((r) => r.kind === 'paste' || (r.text === undefined) !== (r.base64 === undefined), { message: "Send the file's text or its bytes, not both.", path: ['text'] });
export type AddItemRequest = z.infer<typeof AddItemRequestSchema>;

export const ApplyRequestSchema = z.object({ edit: z.record(z.string(), z.unknown()).optional() });
export type ApplyRequest = z.infer<typeof ApplyRequestSchema>;
export const SetRoleRequestSchema = z.object({ role: z.string().nullable() });
export const DismissedRequestSchema = z.object({ dismissed: z.boolean() });
export const ImportedRequestSchema = z.object({ collection: z.string().min(1) });

/** GET /api/inbox/items/:id/suggestions/:sid/preview: the questions as import review rows. */
export const QuestionsPreviewSchema = z.object({ source: z.string(), preview: PreviewResponseSchema });
export type QuestionsPreview = z.infer<typeof QuestionsPreviewSchema>;

export { PastedTextSchema };
