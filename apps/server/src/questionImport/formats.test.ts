import { describe, expect, it } from 'vitest';
import { readEntries } from './formats.ts';

const read = (path: string, text: string) => readEntries(path, text);

describe('Markdown', () => {
  it('reads the front matter and the text below it as one question', () => {
    expect(read('q.md', '---\ncategory: coding\ntags: [a]\n---\nReverse a list.\n')).toEqual({ entries: [{ raw: { category: 'coding', tags: ['a'], text: 'Reverse a list.' } }] });
  });

  it('refuses front matter in another language and runs nothing', () => {
    (globalThis as Record<string, unknown>).pwned = false;
    const result = read('q.md', '---js\n{ category: (globalThis.pwned = true, "x") }\n---\nQ?\n');

    expect(result.error).toMatch(/Front matter must be YAML/);
    expect((globalThis as Record<string, unknown>).pwned).toBe(false);
  });

  it('reports a file without front matter', () => {
    expect(read('q.md', 'Just text').error).toMatch(/Missing front matter/);
  });
});

describe('YAML and JSON', () => {
  it('reads a list, a questions list or one question, with item numbers for lists', () => {
    expect(read('a.yaml', '- text: A\n- text: B\n').entries).toEqual([{ location: 'item 1', raw: { text: 'A' } }, { location: 'item 2', raw: { text: 'B' } }]);
    expect(read('a.yml', 'questions:\n  - text: A\n').entries).toEqual([{ location: 'item 1', raw: { text: 'A' } }]);
    expect(read('a.json', '{"text": "A"}').entries).toEqual([{ raw: { text: 'A' } }]);
    expect(read('a.json', '{"questions": [{"text": "A"}, "oops"]}').entries).toEqual([
      { location: 'item 1', raw: { text: 'A' } },
      { location: 'item 2', error: 'Each item must be a question with "key: value" fields.' },
    ]);
  });

  it('reports a file that is not valid YAML or JSON', () => {
    expect(read('a.yaml', 'text: [unclosed').error).toMatch(/not valid YAML/);
    expect(read('a.json', '{"text": ').error).toMatch(/not valid JSON/);
  });

  it('reports a file whose top level is neither a list nor a question', () => {
    expect(read('a.yaml', 'just words').error).toBe('List the questions, or give a "questions" list or one question with a "text" field.');
  });

  it('refuses YAML that expands aliases without limit', () => {
    const bomb = ['a: &a ["x","x","x","x","x","x","x","x","x","x"]', ...Array.from({ length: 8 }, (_, i) => `${String.fromCharCode(98 + i)}: &${String.fromCharCode(98 + i)} [*${String.fromCharCode(97 + i)},*${String.fromCharCode(97 + i)},*${String.fromCharCode(97 + i)},*${String.fromCharCode(97 + i)},*${String.fromCharCode(97 + i)},*${String.fromCharCode(97 + i)},*${String.fromCharCode(97 + i)},*${String.fromCharCode(97 + i)},*${String.fromCharCode(97 + i)},*${String.fromCharCode(97 + i)}]`)].join('\n');

    expect(read('a.yaml', bomb).error).toMatch(/not valid YAML/);
  });

  it('reads custom YAML tags as plain data', () => {
    expect(read('a.yaml', 'text: !!js/function "function () { return 1 }"\n').entries?.[0]?.raw).toEqual({ text: 'function () { return 1 }' });
  });
});

describe('CSV', () => {
  it('reads a header row, then one question per row numbered with the header as row 1', () => {
    const csv = '\uFEFFText,Category,Tags\n"Design a chat app, with ""presence""",system-design,chat;ws\n\nSecond,,\n"Multi\nline",coding,\n';

    expect(read('a.csv', csv).entries).toEqual([
      { location: 'row 2', raw: { text: 'Design a chat app, with "presence"', category: 'system-design', tags: 'chat;ws' } },
      { location: 'row 3', raw: { text: 'Second', category: '', tags: '' } },
      { location: 'row 4', raw: { text: 'Multi\nline', category: 'coding', tags: '' } },
    ]);
  });

  it('accepts a "question" column and rows of uneven length', () => {
    expect(read('a.csv', 'QUESTION\nA,extra\n').entries).toEqual([{ location: 'row 2', raw: { question: 'A' } }]);
  });

  it('reports a file without a text or question column', () => {
    expect(read('a.csv', 'title,category\nA,coding\n').error).toBe('Add a header row with a "text" (or "question") column.');
  });

  it('reports a file that is not valid CSV', () => {
    expect(read('a.csv', 'text\n"unclosed\n').error).toMatch(/not valid CSV/);
  });
});
