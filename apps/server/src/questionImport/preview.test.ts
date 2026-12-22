import type { FieldError, ImportFile, QuestionDraft } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { BankError } from '../questionBank/index.ts';
import { type PreviewDeps, previewEntries, previewFiles } from './preview.ts';

const deps: PreviewDeps = {
  taxonomy: {
    categories: [
      { id: 'behavioral', name: 'Behavioral', subcategories: [{ id: 'conflict', name: 'Conflict', keywords: ['dispute'] }, { id: 'failure', name: 'Failure' }] },
      { id: 'coding', name: 'Coding', subcategories: [{ id: 'graphs', name: 'Graphs' }] },
    ],
  },
  questions: [{ id: 'peer', title: 'Peer conflict', text: 'Tell me about a conflict with a peer.' }],
  check: (draft: QuestionDraft): FieldError[] => [
    ...draft.levels.filter((l) => l !== 'em').map((l) => ({ field: 'levels', message: `Unknown level "${l}".` })),
    ...draft.followUps.filter((f) => f === 'bad').map(() => ({ field: 'followUps', message: 'Bad follow-up.' })),
    ...(deps.taxonomy.categories.some((c) => c.id === draft.category) ? [] : [{ field: 'category', message: 'Unknown category.' }]),
  ],
};

const file = (path: string, text?: string, size = text?.length ?? 0): ImportFile => ({ path, size, ...(text === undefined ? {} : { text }) });
const preview = (...files: ImportFile[]) => previewFiles(files, deps);

describe('previewFiles', () => {
  it('lists question rows in file order then row order, with keys, drafts and guesses', () => {
    const result = preview(file('a.csv', 'text,category,subcategory\nA dispute,,\nBuild order,coding,graphs\n'), file('b.md', '---\ncategory: behavioral\nsubcategory: failure\n---\nFailed launch\n'));

    expect(result.rows.map((r) => [r.key, r.file, r.location, r.status, r.draft?.category, r.draft?.subcategory, r.guess])).toEqual([
      ['r1', 'a.csv', 'row 2', 'new', 'behavioral', 'conflict', 'keywords'],
      ['r2', 'a.csv', 'row 3', 'new', 'coding', 'graphs', 'file'],
      ['r3', 'b.md', undefined, 'new', 'behavioral', 'failure', 'file'],
    ]);
    expect(result.rows[0]!.draft).toMatchObject({ text: 'A dispute', tracks: ['em', 'ic'] });
    expect(result).toMatchObject({ fileCount: 2, questionCount: 3 });
  });

  it('turns field problems into error rows that name the file key, without a draft', () => {
    const result = preview(file('a.yaml', '- text: Q one\n  category: coding\n  levels: [wizard]\n- text: Q two\n  category: coding\n  follow_ups: [bad]\n- title: no text\n'));

    expect(result.rows.map((r) => [r.location, r.status, r.errors, r.draft])).toEqual([
      ['item 1', 'error', [{ field: 'levels', message: 'Unknown level "wizard".' }], undefined],
      ['item 2', 'error', [{ field: 'follow_ups', message: 'Bad follow-up.' }], undefined],
      ['item 3', 'error', [{ field: 'text', message: 'Missing question text.' }], undefined],
    ]);
    expect(result.questionCount).toBe(0);
  });

  it('marks a row without a category guess as needing one, checking its other fields with a stand-in category', () => {
    const [ok, bad] = preview(file('a.json', '[{"text": "First ninety days?"}, {"text": "Second?", "levels": ["x"]}]')).rows;

    expect(ok).toMatchObject({ status: 'needs-category', guess: 'none', errors: [] });
    expect(ok!.draft).not.toHaveProperty('category');
    expect(bad).toMatchObject({ status: 'error', errors: [{ field: 'levels' }] });
  });

  it('keeps the note about an unknown category from the file', () => {
    expect(preview(file('a.json', '{"text": "A dispute", "category": "finance"}')).rows[0]).toMatchObject({ status: 'new', note: 'The file\'s category "finance" is not in the taxonomy.' });
  });

  it('lists a file-level problem as one error row', () => {
    expect(preview(file('a.json', '{oops')).rows).toEqual([{ key: 'r1', file: 'a.json', status: 'error', errors: [{ message: expect.stringMatching(/not valid JSON/) }] }]);
  });

  it('flags duplicates of existing questions and of earlier rows', () => {
    const result = preview(file('a.csv', 'text,category\ntell me about a CONFLICT with a peer,behavioral\nShard it,coding\nshard it!,coding\n'));

    expect(result.rows.map((r) => [r.status, r.duplicateOf])).toEqual([
      ['duplicate', { kind: 'question', id: 'peer', title: 'Peer conflict' }],
      ['new', undefined],
      ['duplicate', { kind: 'row', key: 'r2', label: 'a.csv row 3' }],
    ]);
  });

  it('marks every row a duplicate when the same file is previewed after its questions exist (SC-002)', () => {
    const first = preview(file('a.csv', 'text,category\nOne,coding\nTwo,coding\n'));
    const imported = first.rows.map((r, i) => ({ id: `q${i}`, title: r.draft!.text, text: r.draft!.text }));

    const again = previewFiles([file('a.csv', 'text,category\nOne,coding\nTwo,coding\n')], { ...deps, questions: imported });

    expect(again.rows.map((r) => r.status)).toEqual(['duplicate', 'duplicate']);
  });

  it('lists unsupported files as skipped and ignores hidden files and folders', () => {
    const result = preview(file('notes.txt', 'hi'), file('.hidden.md', '---\ncategory: coding\n---\nQ'), file('dir/.git/x.md', 'x'), file('dir/q.MD', '---\ncategory: coding\n---\nQ'));

    expect(result.rows.map((r) => [r.file, r.status])).toEqual([
      ['notes.txt', 'skipped'],
      ['dir/q.MD', 'new'],
    ]);
    expect(result.rows[0]!.errors).toEqual([{ message: 'Not a .md, .yaml, .yml, .json or .csv file.' }]);
    expect(result.fileCount).toBe(1);
  });

  it('lists a file over 1 MB as an error without reading it, whatever size it claims', () => {
    const big = 'x'.repeat(1_000_001);

    expect(preview(file('big.csv', undefined, 2_000_000)).rows[0]).toMatchObject({ status: 'error', errors: [{ message: 'The file is larger than 1 MB, the most one import reads.' }] });
    expect(preview(file('big.csv', big, 10)).rows[0]).toMatchObject({ status: 'error', errors: [{ message: 'The file is larger than 1 MB, the most one import reads.' }] });
    expect(preview(file('empty.csv')).rows[0]).toMatchObject({ status: 'error', errors: [{ message: 'The file could not be read.' }] });
  });

  it('refuses a batch over 5 MB or over 1,000 questions', () => {
    const chunk = 'x'.repeat(900_000);
    const manyBig = Array.from({ length: 6 }, (_, i) => file(`${i}.md`, chunk));
    const manyRows = `text,category\n${Array.from({ length: 1001 }, (_, i) => `Q ${i},coding`).join('\n')}\n`;

    expect(() => previewFiles(manyBig, deps)).toThrow(BankError);
    expect(() => preview(file('a.csv', manyRows))).toThrow(/1,000 questions/);
  });
});

describe('previewEntries', () => {
  it('reviews questions found in text like file rows: given categories, keyword guesses, duplicates', () => {
    const result = previewEntries('pasted text', [
      { text: 'Walk me through a graph search.', category: 'coding', subcategory: 'graphs', tags: ['bfs'] },
      { text: 'Describe a dispute you settled.' },
      { text: 'Tell me about a conflict with a peer.' },
      { text: 'Something else entirely.', category: 'cooking', subcategory: 'pasta' },
    ], deps);
    expect(result.rows.map((r) => [r.file, r.location, r.status, r.draft?.category, r.guess])).toEqual([
      ['pasted text', 'question 1', 'new', 'coding', 'file'],
      ['pasted text', 'question 2', 'new', 'behavioral', 'keywords'],
      ['pasted text', 'question 3', 'duplicate', 'behavioral', 'keywords'],
      ['pasted text', 'question 4', 'needs-category', undefined, 'none'],
    ]);
    expect(result.rows[0]!.draft?.tags).toEqual(['bfs']);
    expect(result).toMatchObject({ fileCount: 1, questionCount: 4 });
  });
});
