import { describe, expect, it } from 'vitest';
import { ApiErrorCodes } from './api.ts';
import { TaxonomyFileSchema } from './content.ts';
import { ConfirmRequestSchema, IMPORT_LIMITS, ImportDraftSchema, ImportFileSchema, ImportResultSchema, ImportRowSchema, PreviewRequestSchema } from './importApi.ts';

const draft = { text: 'Q?', tracks: [], levels: [], tags: [], signals: [], followUps: [] };

describe('IMPORT_LIMITS', () => {
  it('caps files at 1 MB, batches at 5 MB, 200 files and 1,000 questions', () => {
    expect(IMPORT_LIMITS).toEqual({ maxFileBytes: 1_000_000, maxBatchBytes: 5_000_000, maxFiles: 200, maxQuestions: 1000, maxSourceLabel: 80 });
  });
});

describe('ImportFileSchema', () => {
  it('accepts a path, a size and optional text', () => {
    expect(ImportFileSchema.parse({ path: 'a/b.csv', size: 3, text: 'x,y' })).toEqual({ path: 'a/b.csv', size: 3, text: 'x,y' });
    expect(ImportFileSchema.safeParse({ path: 'big.csv', size: 2_000_000 }).success).toBe(true);
  });

  it('rejects an empty or overlong path and a negative size', () => {
    expect(ImportFileSchema.safeParse({ path: '', size: 1 }).success).toBe(false);
    expect(ImportFileSchema.safeParse({ path: 'x'.repeat(501), size: 1 }).success).toBe(false);
    expect(ImportFileSchema.safeParse({ path: 'a.md', size: -1 }).success).toBe(false);
  });
});

describe('PreviewRequestSchema', () => {
  it('needs at least one file and at most 200', () => {
    expect(PreviewRequestSchema.safeParse({ files: [] }).success).toBe(false);
    const files = Array.from({ length: 201 }, (_, i) => ({ path: `${i}.md`, size: 1 }));
    expect(PreviewRequestSchema.safeParse({ files }).success).toBe(false);
  });
});

describe('ImportDraftSchema', () => {
  it('leaves category, subcategory and id optional', () => {
    expect(ImportDraftSchema.parse({ text: 'Q?' })).toEqual(draft);
    expect(ImportDraftSchema.parse({ text: 'Q?', id: 'q', category: 'c', subcategory: 's' })).toMatchObject({ id: 'q', category: 'c' });
  });
});

describe('ImportRowSchema', () => {
  it('accepts a duplicate of an existing question and of an earlier row', () => {
    const base = { key: 'r1', file: 'a.csv', location: 'row 2', status: 'duplicate', draft, guess: 'keywords', errors: [] };
    expect(ImportRowSchema.safeParse({ ...base, duplicateOf: { kind: 'question', id: 'q', title: 'Q' } }).success).toBe(true);
    expect(ImportRowSchema.safeParse({ ...base, duplicateOf: { kind: 'row', key: 'r0', label: 'a.csv row 1' } }).success).toBe(true);
  });

  it('accepts an error row without a draft and rejects unknown statuses', () => {
    expect(ImportRowSchema.safeParse({ key: 'r1', file: 'a.csv', status: 'error', errors: [{ field: 'text', message: 'Missing.' }] }).success).toBe(true);
    expect(ImportRowSchema.safeParse({ key: 'r1', file: 'a.csv', status: 'maybe', errors: [] }).success).toBe(false);
  });
});

describe('ConfirmRequestSchema', () => {
  it('needs items with a category and subcategory', () => {
    const item = { draft: { ...draft, category: 'c', subcategory: 's' } };
    expect(ConfirmRequestSchema.safeParse({ source: 'a.csv', items: [item] }).success).toBe(true);
    expect(ConfirmRequestSchema.safeParse({ source: 'a.csv', items: [{ draft }] }).success).toBe(false);
    expect(ConfirmRequestSchema.safeParse({ source: 'a.csv', items: [] }).success).toBe(false);
  });

  it('caps the batch at 1,000 items', () => {
    const items = Array.from({ length: 1001 }, () => ({ draft: { ...draft, category: 'c', subcategory: 's' } }));
    expect(ConfirmRequestSchema.safeParse({ source: 'a.csv', items }).success).toBe(false);
  });
});

describe('ImportResultSchema', () => {
  it('holds the collection, the questions and the folders written', () => {
    const collection = { id: 'imp', name: 'Imported', kind: 'hand', questionCount: 1, editable: true, deletable: true };
    const result = { collection, questions: [{ id: 'q', title: 'Q', path: 'questions/c/s/q.md' }], folders: ['questions/c/s'] };
    expect(ImportResultSchema.parse(result)).toEqual(result);
  });
});

describe('import additions elsewhere', () => {
  it('adds the too_large error code', () => {
    expect(ApiErrorCodes).toContain('too_large');
  });

  it('accepts optional keywords on taxonomy categories and subcategories', () => {
    const taxonomy = { categories: [{ id: 'c', name: 'C', keywords: ['cee'], subcategories: [{ id: 's', name: 'S', keywords: ['ess', 'esses'] }] }] };
    expect(TaxonomyFileSchema.parse(taxonomy).categories[0]?.subcategories[0]?.keywords).toEqual(['ess', 'esses']);
  });
});
