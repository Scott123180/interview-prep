import { posix } from 'node:path';
import type { CollectionSummary, ConfirmRequest, ImportResult, PreviewRequest, PreviewResponse, Question } from '@interview-prep/shared';
import type { ContentLibrary } from '../content/index.ts';
import type { CollectionStore, QuestionWriter } from '../questionBank/index.ts';
import { cleanSourceLabel } from './normalize.ts';
import { previewFiles } from './preview.ts';

export interface ImporterDeps {
  content: ContentLibrary;
  writer: QuestionWriter;
  collections: CollectionStore;
  /** The clock for the collection's date; injected so tests are stable. */
  now?: () => Date;
}

/** Reads chosen files into review rows, and writes a confirmed batch (feature 004). */
export interface Importer {
  preview(request: PreviewRequest): PreviewResponse;
  confirm(request: ConfirmRequest): Promise<ImportResult>;
}

/** `YYYY-MM-DD` in local time. */
const localDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const describeBatch = (count: number, source: string, date: string) => `${count} ${count === 1 ? 'question' : 'questions'} imported from ${source} on ${date}.`;

function resultOf(collection: CollectionSummary, questions: Question[]): ImportResult {
  const folders = [...new Set(questions.map((q) => posix.dirname(q.path)))];
  return { collection, questions: questions.map((q) => ({ id: q.id, title: q.title, path: q.path })), folders };
}

export function createImporter({ content, writer, collections, now = () => new Date() }: ImporterDeps): Importer {
  function preview(request: PreviewRequest): PreviewResponse {
    const snapshot = content.snapshot();
    return previewFiles(request.files, { taxonomy: snapshot.taxonomy, questions: snapshot.questions, check: writer.check });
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

  return { preview, confirm };
}
