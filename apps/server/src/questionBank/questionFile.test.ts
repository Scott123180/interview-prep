import type { Question, QuestionDraft } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_CONTENT_DIR, createContentLibrary, validateQuestionSource } from '../content/index.ts';
import { cleanDraft, draftFromQuestion, keptFromQuestion, renderQuestionFile } from './questionFile.ts';

const draft: QuestionDraft = {
  title: 'Handling a missed deadline',
  text: 'Tell me about a time your team missed a deadline.',
  category: 'behavioral',
  subcategory: 'failure',
  tracks: ['em', 'ic'],
  levels: ['em', 'senior'],
  difficulty: 'medium',
  tags: ['deadlines', 'communication'],
  signals: ['Raised the risk early'],
  followUps: ['What would you do differently?', 'Did HR get involved? When?'],
};

describe('renderQuestionFile', () => {
  it('writes the documented key order, flow lists for short values and the text as the body', () => {
    const text = renderQuestionFile('handling-a-missed-deadline', draft, { source: 'mine' });

    expect(text).toBe(`---
id: handling-a-missed-deadline
title: Handling a missed deadline
category: behavioral
subcategory: failure
tracks: [em, ic]
levels: [em, senior]
difficulty: medium
tags: [deadlines, communication]
signals:
  - Raised the risk early
follow_ups:
  - What would you do differently?
  - Did HR get involved? When?
source: mine
---
Tell me about a time your team missed a deadline.
`);
  });

  it('leaves out empty lists and unset fields', () => {
    const text = renderQuestionFile('q', { text: 'Why?', category: 'c', subcategory: 's', tracks: ['ic'], levels: [], tags: [], signals: [], followUps: [] }, { source: 'mine' });

    expect(text).toBe('---\nid: q\ncategory: c\nsubcategory: s\ntracks: [ic]\nsource: mine\n---\nWhy?\n');
  });

  it('keeps preserved fields and unknown keys after the known ones', () => {
    const text = renderQuestionFile('q', { ...draft, signals: [], followUps: [], tags: [], levels: [] }, {
      source: 'built-in',
      rubric: 'behavioral',
      starterCode: 'def f():',
      tests: [{ input: '1', expected: '2' }],
      extra: { owner: 'me', notes: ['a'] },
    });

    expect(text).toContain('source: built-in\nrubric: behavioral\nstarter_code: "def f():"\ntests:\n  - input: "1"\n    expected: "2"\nowner: me\nnotes:\n  - a\n---');
  });

  it('writes why_asked after tags, pitfalls after signals and references after follow-ups (032)', () => {
    const text = renderQuestionFile('q', { ...draft, tags: [], levels: [], followUps: ['Then?'] }, {
      source: 'built-in',
      whyAsked: 'To see judgment.',
      pitfalls: ['No result'],
      references: [{ title: 'High Output Management', author: 'Andrew S. Grove', year: 1983 }, { title: 'Web', url: 'https://x.example/a', accessed: '2026-12-31' }],
    });

    expect(text).toContain(
      'difficulty: medium\nwhy_asked: To see judgment.\nsignals:\n  - Raised the risk early\npitfalls:\n  - No result\nfollow_ups:\n  - Then?\nreferences:\n  - title: High Output Management\n    author: Andrew S. Grove\n    year: 1983\n  - title: Web\n    url: https://x.example/a\n    accessed: 2026-12-31\nsource: built-in\n',
    );
  });

  it('carries why, pitfalls and references from a question into the kept fields (032)', () => {
    const q = { source: 'built-in', whyAsked: 'W', pitfalls: ['P'], references: [{ title: 'T' }] } as unknown as Question;

    expect(keptFromQuestion(q)).toMatchObject({ whyAsked: 'W', pitfalls: ['P'], references: [{ title: 'T' }] });
  });

  it('never lets an unknown why_asked or references key replace the kept ones (032)', () => {
    const text = renderQuestionFile('q', draft, { source: 'mine', whyAsked: 'Kept.', extra: { why_asked: 'Other', references: [{ title: 'Other' }] } });

    expect(text).toContain('why_asked: Kept.');
    expect(text).not.toContain('Other');
  });

  it('never lets an unknown key replace a known one', () => {
    const text = renderQuestionFile('q', draft, { source: 'mine', extra: { category: 'other' } });

    expect(text).toContain('category: behavioral');
    expect(text).not.toContain('other');
  });
});

describe('cleanDraft', () => {
  it('trims values, drops blank list entries and a blank title', () => {
    const cleaned = cleanDraft({ ...draft, title: '  ', text: '  Why?\n', tags: [' a ', ''], signals: ['', ' s '], followUps: ['  '] });

    expect(cleaned).toMatchObject({ text: 'Why?', tags: ['a'], signals: ['s'], followUps: [] });
    expect(cleaned.title).toBeUndefined();
  });
});

describe('round trip over the built-in questions (SC-003)', () => {
  it('renders every seed question into a file that loads back to the same values', async () => {
    const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR });
    const snapshot = content.snapshot();
    // The coding block (021) is not in the draft: the writer copies it from the file itself (questionWriter.test.ts).
    const stripLocation = ({ origin: _o, path: _p, file: _f, coding: _c, ...rest }: Question) => rest;

    for (const question of snapshot.questions) {
      const text = renderQuestionFile(question.id, draftFromQuestion(question), keptFromQuestion(question));
      const check = validateQuestionSource(snapshot, { text, file: `/lib/${question.path}`, path: question.path, origin: 'library' });

      expect(check.issues, question.id).toEqual([]);
      expect(stripLocation(check.question!), question.id).toEqual(stripLocation(question));
    }
  });
});
