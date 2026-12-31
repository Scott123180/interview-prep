import { describe, expect, it } from 'vitest';
import { LoadIssueSchema, QuestionQuerySchema, QuestionSchema, QuestionSummarySchema, TaxonomyWithCountsSchema } from './contentApi.ts';

const question = {
  id: 'people-underperformer',
  title: 'Managing an underperformer',
  text: 'Tell me about a time you managed an engineer who was underperforming.',
  category: 'people-management',
  subcategory: 'performance',
  tracks: ['em'],
  levels: ['em', 'senior_em'],
  difficulty: 'medium',
  tags: ['performance'],
  followUps: ['What if the plan had not worked?'],
  signals: ['Diagnosed the cause before acting'],
  whyAsked: 'To see how you handle performance.',
  pitfalls: ['Waited too long'],
  references: [{ title: 'The Manager’s Path', author: 'Camille Fournier' }],
  source: 'built-in',
  origin: 'built-in',
  path: 'questions/people-management/performance/underperformer.md',
  file: '/repo/content/questions/people-management/performance/underperformer.md',
};

describe('QuestionQuerySchema', () => {
  it('accepts every filter plus a collection id', () => {
    const query = { category: 'coding', subcategory: 'dp', track: 'ic', level: 'staff', tag: 'graphs', difficulty: 'hard', source: 'mine', q: 'cache', collection: 'loop' };

    expect(QuestionQuerySchema.parse(query)).toEqual(query);
  });

  it('rejects a track, difficulty or source outside the allowed values, naming the parameter', () => {
    const result = QuestionQuerySchema.safeParse({ track: 'manager', difficulty: 'x', source: 'web' });

    expect(result.error?.issues.map((i) => i.path[0])).toEqual(['track', 'difficulty', 'source']);
  });
});

describe('question shapes', () => {
  it('parses a full question', () => {
    expect(QuestionSchema.parse(question).followUps).toHaveLength(1);
  });

  it('drops the long fields from a summary', () => {
    const summary = QuestionSummarySchema.parse(question);

    expect(summary).not.toHaveProperty('text');
    expect(summary).not.toHaveProperty('signals');
    expect(summary).not.toHaveProperty('whyAsked');
    expect(summary).not.toHaveProperty('references');
    expect(summary.path).toBe(question.path);
  });
});

describe('LoadIssueSchema', () => {
  it('requires file, origin, field, message and an error or warning severity', () => {
    expect(LoadIssueSchema.safeParse({ file: '/a.md', origin: 'library', field: 'tracks.0', message: 'x', severity: 'error' }).success).toBe(true);
    expect(LoadIssueSchema.safeParse({ file: '/a.md', origin: 'library', field: 'x', message: 'x', severity: 'info' }).success).toBe(false);
  });
});

describe('TaxonomyWithCountsSchema', () => {
  it('carries counts on categories and subcategories', () => {
    const taxonomy = { total: 2, categories: [{ id: 'coding', name: 'Coding', questionCount: 2, subcategories: [{ id: 'dp', name: 'DP', questionCount: 2 }] }] };

    expect(TaxonomyWithCountsSchema.parse(taxonomy)).toEqual(taxonomy);
  });
});
