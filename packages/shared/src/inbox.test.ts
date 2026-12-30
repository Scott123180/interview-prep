import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { camelKeys, ExtractionAnswerSchema, INBOX_LIMITS, ItemFileSchema, KIND_FIELDS, needsItemRole, snakeKeys } from './inbox.ts';
import { AddItemRequestSchema } from './inboxApi.ts';

const AT = '2026-12-21T10:00:00.000Z';

const fileExample = {
  title: 'Re: Phone screen with Larkspur',
  source: 'paste',
  received: AT,
  status: 'new',
  role: 'larkspur-systems-engineering-manager',
  role_quote: 'the Engineering Manager role at Larkspur',
  extraction: { at: AT, ai: { provider: 'claude', model: 'claude-opus-5-5', effort: 'low' }, summary: 'Recruiter email.', dropped: 1 },
  suggestions: [
    { id: 's1', kind: 'stage', quote: 'move you to screening', state: 'applied', change: 'c3', stage: 'screening' },
    { id: 's2', kind: 'contact', quote: 'Dana Ruiz, Recruiter', state: 'pending', name: 'Dana Ruiz', relation: 'Recruiter' },
    { id: 's3', kind: 'new-role', quote: 'Staff Software Engineer', state: 'pending', company: 'Kestrel Health', title: 'Staff Software Engineer', track: 'ic', level_name: 'L6', job_description: true },
    { id: 's4', kind: 'questions', quote: 'Tell me', state: 'imported', collection: 'imported-x', questions: [{ text: 'Tell me about a conflict.', quote: 'Tell me', category: null, subcategory: null, tags: [] }] },
  ],
};

const issuePath = (result: z.ZodSafeParseResult<unknown>) => (result.success ? undefined : result.error.issues[0]?.path.join('.'));

describe('ItemFileSchema', () => {
  it('reads the contract example, filling absent nullable fields with null and camelCasing keys', () => {
    const item = ItemFileSchema.parse(fileExample);
    expect(item.suggestions[1]).toEqual({ id: 's2', kind: 'contact', quote: 'Dana Ruiz, Recruiter', state: 'pending', change: null, collection: null, name: 'Dana Ruiz', relation: 'Recruiter', email: null });
    expect(item.suggestions[2]).toMatchObject({ kind: 'new-role', levelName: 'L6', jobDescription: true });
  });

  it('defaults the status to new and the suggestions to none', () => {
    expect(ItemFileSchema.parse({ title: 'Notes', source: 'watch', file_name: 'notes.txt', received: AT })).toMatchObject({ status: 'new', suggestions: [] });
  });

  it.each([
    [{ ...fileExample, source: 'email' }, 'source'],
    [{ ...fileExample, status: 'done' }, 'status'],
    [{ ...fileExample, suggestions: [{ ...fileExample.suggestions[0], state: 'maybe' }] }, 'suggestions.0.state'],
    [{ ...fileExample, suggestions: [{ ...fileExample.suggestions[0], kind: 'salary' }] }, 'suggestions.0.kind'],
    [{ ...fileExample, suggestions: [{ ...fileExample.suggestions[0], quote: '' }] }, 'suggestions.0.quote'],
  ])('names the bad field %#', (data, path) => {
    expect(issuePath(ItemFileSchema.safeParse(data))).toBe(path);
  });
});

describe('KIND_FIELDS', () => {
  it('checks each kind like the role form', () => {
    expect(KIND_FIELDS.contact.safeParse({ name: 'Dana', relation: null, email: 'not-an-email' }).success).toBe(false);
    expect(KIND_FIELDS.round.safeParse({ name: 'Onsite', date: '2027-13-01' }).success).toBe(false);
    expect(KIND_FIELDS.stage.safeParse({ stage: 'offer' }).success).toBe(true);
    expect(KIND_FIELDS['level-name'].safeParse({ levelName: 'x'.repeat(41) }).success).toBe(false);
    expect(KIND_FIELDS['new-role'].safeParse({ company: 'K', title: 'T', track: 'pm', levelName: null, jobDescription: false }).success).toBe(false);
    expect(KIND_FIELDS.questions.safeParse({ questions: [] }).success).toBe(false);
    expect(KIND_FIELDS.note.parse({ text: '  HM call  ' })).toEqual({ text: 'HM call' });
  });
});

describe('ExtractionAnswerSchema', () => {
  const answer = {
    summary: 'Recruiter email booking a phone screen.',
    role: { slug: 'larkspur', quote: 'Larkspur' },
    suggestions: [
      { kind: 'stage', quote: 'screening', stage: 'screening' },
      { kind: 'round', quote: 'phone screen on January 6', name: 'Phone screen', date: '2027-01-06' },
      { kind: 'contact', quote: 'Dana Ruiz', name: 'Dana Ruiz', relation: null, email: null },
    ],
  };

  it('accepts a union of kinds with explicit nulls', () => {
    expect(ExtractionAnswerSchema.parse(answer).suggestions).toHaveLength(3);
  });

  it('turns one malformed suggestion into null instead of failing the whole answer', () => {
    const parsed = ExtractionAnswerSchema.parse({ ...answer, suggestions: [answer.suggestions[0], { kind: 'contact', quote: 'Dana', name: 'Dana' }] });
    expect(parsed.suggestions).toEqual([answer.suggestions[0], null]);
  });

  it('caps the list', () => {
    const many = Array.from({ length: INBOX_LIMITS.suggestions + 1 }, () => answer.suggestions[0]);
    expect(ExtractionAnswerSchema.safeParse({ ...answer, suggestions: many }).success).toBe(false);
  });

  it('converts to a JSON schema whose suggestions are an anyOf', () => {
    const json = JSON.stringify(z.toJSONSchema(ExtractionAnswerSchema));
    expect(json).toContain('"anyOf"');
    expect(json).not.toContain('"oneOf"');
  });

  it('keeps each suggestion strict in the JSON schema sent to the CLI', () => {
    const items = JSON.stringify((z.toJSONSchema(ExtractionAnswerSchema) as unknown as { properties: { suggestions: { items: unknown } } }).properties.suggestions.items);
    for (const kind of ['new-role', 'stage', 'round', 'contact', 'questions', 'note']) expect(items).toContain(`"const":"${kind}"`);
    expect(items).toContain(`"maxLength":${INBOX_LIMITS.quote}`);
  });
});

describe('AddItemRequestSchema', () => {
  it('trims pasted text and refuses empty or over-long text', () => {
    expect(AddItemRequestSchema.parse({ kind: 'paste', text: '  Hello  ' })).toEqual({ kind: 'paste', text: 'Hello' });
    expect(AddItemRequestSchema.safeParse({ kind: 'paste', text: '   ' }).success).toBe(false);
    expect(AddItemRequestSchema.safeParse({ kind: 'paste', text: 'x'.repeat(INBOX_LIMITS.textChars + 1) }).success).toBe(false);
  });

  it('takes a file with exactly one of its text or its bytes', () => {
    expect(AddItemRequestSchema.safeParse({ kind: 'file', name: 'a.txt', text: 'Hi' }).success).toBe(true);
    expect(AddItemRequestSchema.safeParse({ kind: 'file', name: 'a.pdf', base64: 'JVBE' }).success).toBe(true);
    expect(AddItemRequestSchema.safeParse({ kind: 'file', name: 'a.txt' }).success).toBe(false);
    expect(AddItemRequestSchema.safeParse({ kind: 'file', name: 'a.txt', text: 'Hi', base64: 'JVBE' }).success).toBe(false);
  });
});

describe('key conversion', () => {
  it('turns camelCase keys into snake_case and back, dropping nulls on the way out', () => {
    expect(snakeKeys({ levelName: 'L6', jobDescription: true, email: null })).toEqual({ level_name: 'L6', job_description: true });
    expect(camelKeys({ level_name: 'L6', job_description: true })).toEqual({ levelName: 'L6', jobDescription: true });
  });
});

describe('story candidates (019)', () => {
  it('reads a story candidate with null parts and at most six competencies', () => {
    const story = { kind: 'story-candidate', quote: 'cut pages', title: 'Cutting pages', situation: null, task: null, action: 'Rebuilt alerts.', result: null, competencies: ['ownership'] };
    expect(ExtractionAnswerSchema.parse({ summary: 'Review.', role: null, suggestions: [story] }).suggestions[0]).toMatchObject({ kind: 'story-candidate', competencies: ['ownership'] });
    expect(KIND_FIELDS['story-candidate'].safeParse({ ...story, competencies: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] }).success).toBe(false);
    expect(KIND_FIELDS['story-candidate'].parse({ ...story, competencies: undefined }).competencies).toEqual([]);
  });
});

describe('offer terms (024)', () => {
  const offer = { kind: 'offer', quote: 'base salary of $230,000', base: 230000, bonusPercent: 10, equityKind: 'options', equityPercent: 0.08, strike: 4.1, decideBy: '2027-01-24' };

  it('reads offer terms from the AI with absent fields as null', () => {
    const read = ExtractionAnswerSchema.parse({ summary: 'Offer letter.', role: null, suggestions: [offer] }).suggestions[0];
    expect(read).toMatchObject({ kind: 'offer', base: 230000, equityKind: 'options', signOn: null, levelName: null });
  });

  it('checks edits from the form with the offer rules, numbers given as text', () => {
    expect(KIND_FIELDS.offer.parse({ base: '240,000', bonusPercent: '', decideBy: null })).toMatchObject({ base: 240000, bonusPercent: null });
    expect(issuePath(KIND_FIELDS.offer.safeParse({ base: '-3' }))).toBe('base');
    expect(issuePath(KIND_FIELDS.offer.safeParse({ equityKind: 'stock' }))).toBe('equityKind');
  });

  it('needs the item role, like the role kinds', () => {
    expect(['offer', 'stage', 'note'].every((k) => needsItemRole(k as never))).toBe(true);
    expect(['new-role', 'questions', 'story-candidate'].some((k) => needsItemRole(k as never))).toBe(false);
  });

  it('stores an offer suggestion with snake_case keys and reads it back', () => {
    const stored = { id: 's5', state: 'pending', change: null, collection: null, ...offer };
    const file = ItemFileSchema.parse({ ...fileExample, suggestions: [snakeKeys(stored)] });
    expect(file.suggestions[0]).toMatchObject({ kind: 'offer', bonusPercent: 10, equityPercent: 0.08, teamName: null });
  });
});
