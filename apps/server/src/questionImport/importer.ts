import { posix } from 'node:path';
import type { CollectionSummary, ConfirmRequest, ImportResult, PasteInfo, PastePreview, PreviewRequest, PreviewResponse, Question } from '@interview-prep/shared';
import { type AiRuntime, isAiFailure } from '../ai/index.ts';
import type { ContentLibrary } from '../content/index.ts';
import { BankError, type CollectionStore, type QuestionWriter } from '../questionBank/index.ts';
import { cleanSourceLabel } from './normalize.ts';
import { extractQuestions } from './pasted.ts';
import { type FoundEntry, previewEntries, previewFiles } from './preview.ts';

export interface ImporterDeps {
  content: ContentLibrary;
  writer: QuestionWriter;
  collections: CollectionStore;
  /** The clock for the collection's date; injected so tests are stable. */
  now?: () => Date;
  /** The AI layer, for questions pulled out of pasted text (010). */
  ai?: AiRuntime;
}

/** Reads chosen files into review rows, and writes a confirmed batch (feature 004). */
export interface Importer {
  preview(request: PreviewRequest): PreviewResponse;
  confirm(request: ConfirmRequest): Promise<ImportResult>;
  /** Review rows for questions found elsewhere (pasted text, an inbox item). */
  previewRecords(label: string, entries: readonly FoundEntry[]): PreviewResponse;
  /** One extraction call for pasted text, then review rows (D-145). Throws `ai_failed` 502. */
  previewPasted(text: string): Promise<PastePreview>;
  /** The extraction job's provider, model and effort, for the paste box's privacy line. */
  pasteInfo(): Promise<PasteInfo>;
}

/** The label a pasted-text batch is reviewed and imported under. */
export const PASTED_SOURCE = 'pasted text';

/** `YYYY-MM-DD` in local time. */
const localDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const describeBatch = (count: number, source: string, date: string) => `${count} ${count === 1 ? 'question' : 'questions'} imported from ${source} on ${date}.`;

function resultOf(collection: CollectionSummary, questions: Question[]): ImportResult {
  const folders = [...new Set(questions.map((q) => posix.dirname(q.path)))];
  return { collection, questions: questions.map((q) => ({ id: q.id, title: q.title, path: q.path })), folders };
}

export function createImporter({ content, writer, collections, now = () => new Date(), ai }: ImporterDeps): Importer {
  const deps = () => {
    const snapshot = content.snapshot();
    return { taxonomy: snapshot.taxonomy, questions: snapshot.questions, check: writer.check };
  };
  const preview = (request: PreviewRequest): PreviewResponse => previewFiles(request.files, deps());
  const previewRecords = (label: string, entries: readonly FoundEntry[]) => previewEntries(label, entries, deps());

  async function previewPasted(text: string): Promise<PastePreview> {
    if (!ai) throw new BankError('ai_failed', 'Question extraction is not available.', 502);
    const found = await extractQuestions(ai, text, content.snapshot().taxonomy).catch((error: unknown) => {
      if (!isAiFailure(error)) throw error;
      console.warn(`Question extraction failed (${error.source}, ${error.kind}): ${error.detail}`);
      throw new BankError('ai_failed', error.userMessage, 502);
    });
    return { preview: previewRecords(PASTED_SOURCE, found.entries), dropped: found.dropped, ai: found.ai };
  }

  /** Questions first (all or nothing), then the batch's collection; if that fails the questions are removed (FR-021). */
  async function confirm(request: ConfirmRequest): Promise<ImportResult> {
    const items = request.items.map(({ draft: { id, ...draft } }) => ({ draft, preferredId: id }));
    const questions = await writer.createMany(items, 'imported');
    const source = cleanSourceLabel(request.source);
    const date = localDate(now());
    const ids = questions.map((q) => q.id);
    try {
      const collection = await collections.create(`Imported: ${source} (${date})`, { description: describeBatch(ids.length, source, date), questions: ids });
      return resultOf(collection, questions);
    } catch (error) {
      await writer.removeMany(ids).catch(() => undefined);
      throw error;
    }
  }

  async function pasteInfo(): Promise<PasteInfo> {
    if (!ai) throw new BankError('ai_failed', 'Question extraction is not available.', 502);
    return { extraction: await ai.forJob('extraction').setting() };
  }

  return { preview, confirm, previewRecords, previewPasted, pasteInfo };
}
