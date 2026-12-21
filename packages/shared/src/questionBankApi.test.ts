import { describe, expect, it } from 'vitest';
import { ApiErrorSchema } from './api.ts';
import {
  CollectionListSchema,
  CollectionSummarySchema,
  CreateCollectionRequestSchema,
  NEVER_PRACTICED_ID,
  QuestionDraftSchema,
  UpdateCollectionRequestSchema,
} from './questionBankApi.ts';

describe('QuestionDraftSchema', () => {
  it('accepts a full draft', () => {
    const draft = {
      title: 'Missed deadline',
      text: 'Tell me about a missed deadline.',
      category: 'behavioral',
      subcategory: 'failure',
      tracks: ['em'],
      levels: ['em'],
      difficulty: 'medium',
      tags: ['deadlines'],
      signals: ['Raised the risk early'],
      followUps: ['What would you change?'],
    };

    expect(QuestionDraftSchema.parse(draft)).toEqual(draft);
  });

  it('defaults the lists and leaves title and difficulty unset', () => {
    const parsed = QuestionDraftSchema.parse({ text: 'Q?', category: 'c', subcategory: 's' });

    expect(parsed).toEqual({ text: 'Q?', category: 'c', subcategory: 's', tracks: [], levels: [], tags: [], signals: [], followUps: [] });
  });

  it('checks types only, leaving content rules to the file validation', () => {
    expect(QuestionDraftSchema.safeParse({ text: '', category: '', subcategory: '', tracks: [] }).success).toBe(true);
    expect(QuestionDraftSchema.safeParse({ text: 5, category: 'c', subcategory: 's' }).success).toBe(false);
    expect(QuestionDraftSchema.safeParse({ text: 'Q', category: 'c', subcategory: 's', tracks: ['xx'] }).success).toBe(false);
  });
});

describe('ApiError fields', () => {
  it('carries a list of field errors', () => {
    const body = { error: { code: 'validation_failed', message: 'Fix the highlighted fields.', fields: [{ field: 'text', message: 'Must not be empty.' }] } };

    expect(ApiErrorSchema.parse(body)).toEqual(body);
  });
});

describe('collections', () => {
  const summary = { id: 'loop', name: 'Loop', kind: 'hand', questionCount: 2, editable: true, deletable: true, origin: 'library', path: 'collections/loop.yaml' };

  it('parses a file collection summary and a list', () => {
    expect(CollectionSummarySchema.parse(summary)).toEqual(summary);
    expect(CollectionListSchema.parse({ collections: [summary] }).collections).toHaveLength(1);
  });

  it('parses a computed collection without origin or path', () => {
    const smart = { id: NEVER_PRACTICED_ID, name: 'Never practiced', kind: 'smart', questionCount: 41, editable: false, deletable: false };

    expect(CollectionSummarySchema.parse(smart)).toEqual(smart);
  });

  it('uses a smart id that no file collection id can take', () => {
    expect(NEVER_PRACTICED_ID).toContain(':');
  });

  it('requires a non-empty name to create a collection', () => {
    expect(CreateCollectionRequestSchema.safeParse({ name: '  ' }).success).toBe(false);
    expect(CreateCollectionRequestSchema.parse({ name: ' Loop ' })).toEqual({ name: 'Loop' });
  });

  it('requires at least one change to update a collection', () => {
    expect(UpdateCollectionRequestSchema.safeParse({}).success).toBe(false);
    expect(UpdateCollectionRequestSchema.parse({ add: ['a'] })).toEqual({ add: ['a'] });
    expect(UpdateCollectionRequestSchema.safeParse({ name: '' }).success).toBe(false);
  });
});
