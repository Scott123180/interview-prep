import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { idFromFileName, parseCollection, parseFrontMatter, parsePersona, parseQuestion, parseRubric, parseScale, parseTaxonomy, type SourceFile } from './parse.ts';
import { markdown, questionMd, SCALE_YAML, TAXONOMY_YAML } from './testing.ts';

function src(path: string, text: string, origin: SourceFile['origin'] = 'library'): SourceFile {
  return { path, file: `/root/${path}`, origin, text };
}

describe('idFromFileName', () => {
  it('turns a file name into an id', () => {
    expect(idFromFileName('questions/x/My Question (v2).md')).toBe('my-question-v2');
    expect(idFromFileName('questions/x/underperformer.md')).toBe('underperformer');
  });
});

describe('parseQuestion', () => {
  it('reads a file that starts with a byte-order mark', () => {
    const { value, issues } = parseQuestion(src('questions/behavioral/conflict/q.md', `\uFEFF${questionMd({ id: 'q-bom' })}`));

    expect(issues).toEqual([]);
    expect(value?.id).toBe('q-bom');
  });

  it('never evaluates non-YAML front matter', () => {
    const marker = '__frontMatterEvaluated';
    const text = `---js\n{ id: (globalThis.${marker} = true, 'q-js') }\n---\nText.\n`;

    const { value, issues } = parseQuestion(src('questions/behavioral/conflict/q.md', text));

    expect(value).toBeUndefined();
    expect(issues).toHaveLength(1);
    expect((globalThis as Record<string, unknown>)[marker]).toBeUndefined();
  });

  it('reads front matter and text into a question with camelCase fields', () => {
    const text = questionMd({ id: 'q-1', follow_ups: ['Why?'], signals: ['Owns it'], starter_code: 'x', tests: [{ input: '1', expected: '2' }] });

    const { value, issues } = parseQuestion(src('questions/behavioral/conflict/q.md', text));

    expect(issues).toEqual([]);
    expect(value).toMatchObject({
      id: 'q-1',
      category: 'behavioral',
      subcategory: 'conflict',
      tracks: ['em', 'ic'],
      followUps: ['Why?'],
      signals: ['Owns it'],
      starterCode: 'x',
      tests: [{ input: '1', expected: '2' }],
      text: 'Tell me about a time you disagreed with your manager.',
      origin: 'library',
      path: 'questions/behavioral/conflict/q.md',
      file: '/root/questions/behavioral/conflict/q.md',
    });
  });

  it('keeps only a summary of a coding problem: no hidden tests, hints or reference complexity (021)', () => {
    const coding = {
      function: 'f',
      languages: { python: { signature: 'def f(x)', starter: 'def f(x):\n    pass\n' }, typescript: { signature: 'function f(x)', starter: 'export function f(x) {}\n' } },
      examples: [{ args: [1], expected: 2 }],
      hidden: [{ name: 'secret-case', args: [5], expected: 6 }],
      hints: ['first', 'second', 'third'],
      complexity: { time: 'O(1)', space: 'O(1)' },
    };

    const { value, issues } = parseQuestion(src('questions/coding/x/q.md', questionMd({ id: 'q-c', coding })));

    expect(issues).toEqual([]);
    expect(value?.coding).toEqual({ function: 'f', signature: null, languages: coding.languages, examples: coding.examples, constraints: [], hintCount: 3, hiddenCount: 1 });
    expect(JSON.stringify(value)).not.toContain('secret-case');
  });

  it('names the file and field of an invalid coding problem', () => {
    const tests = { examples: [{ args: [1], expected: 2 }], hidden: [{ args: [5], expected: 6 }], hints: ['first', 'second', 'third'] };
    const { value, issues } = parseQuestion(src('questions/coding/x/q.md', questionMd({ id: 'q-c', coding: { function: 'f', ...tests } })));

    expect(value).toBeUndefined();
    expect(issues.map((i) => i.field)).toContain('coding.languages');
  });

  it('derives every language from a neutral signature and names a bad type (033)', () => {
    const tests = { examples: [{ args: [1], expected: 2 }], hidden: [{ args: [5], expected: 6 }], hints: ['first', 'second', 'third'] };
    const good = parseQuestion(src('questions/coding/x/q.md', questionMd({ id: 'q-c', coding: { signature: 'f(x: int) -> int', ...tests } })));
    expect(Object.keys(good.value!.coding!.languages)).toHaveLength(7);
    expect(good.value!.coding!.signature).toBe('f(x: int) -> int');

    const bad = parseQuestion(src('questions/coding/x/q.md', questionMd({ id: 'q-c', coding: { signature: 'f(x: integer) -> int', ...tests } })));
    expect(bad.value).toBeUndefined();
    expect(bad.issues).toEqual([expect.objectContaining({ field: 'coding.signature', message: expect.stringMatching(/Unknown type "integer"/) })]);

    const wrongArg = parseQuestion(src('questions/coding/x/q.md', questionMd({ id: 'q-c', coding: { signature: 'f(x: int) -> int', ...tests, examples: [{ args: ['one'], expected: 2 }] } })));
    expect(wrongArg.issues.map((i) => i.field)).toContain('coding.examples.0.args.0');
  });

  it('reads why_asked as whyAsked with pitfalls and references (032)', () => {
    const references = [{ title: 'Radical Candor', author: 'Kim Scott', year: 2017 }];
    const text = questionMd({ id: 'q-w', why_asked: 'To see how you handle feedback.', pitfalls: ['Blames the giver'], references });

    const { value, issues } = parseQuestion(src('questions/behavioral/conflict/q-w.md', text));

    expect(issues).toEqual([]);
    expect(value).toMatchObject({ whyAsked: 'To see how you handle feedback.', pitfalls: ['Blames the giver'], references });
    expect(value).not.toHaveProperty('why_asked');
  });

  it('gives a question without research fields empty pitfalls and references and no whyAsked (032)', () => {
    const { value } = parseQuestion(src('questions/behavioral/conflict/q.md', questionMd({ id: 'q-plain' })));

    expect(value).toMatchObject({ pitfalls: [], references: [] });
    expect(value).not.toHaveProperty('whyAsked');
  });

  it('names the file and field of a bad reference address (032)', () => {
    const { value, issues } = parseQuestion(src('questions/behavioral/conflict/q.md', questionMd({ id: 'q-bad', references: [{ title: 'T', url: 'not a url' }] })));

    expect(value).toBeUndefined();
    expect(issues).toEqual([expect.objectContaining({ file: '/root/questions/behavioral/conflict/q.md', field: 'references.0.url' })]);
  });

  it('reads an unverified research question with its source address as sourceUrl', () => {
    const text = questionMd({ id: 'q-r', source: 'research', verified: false, source_url: 'https://x.example/q' });

    const { value } = parseQuestion(src('questions/behavioral/conflict/q-r.md', text));

    expect(value).toMatchObject({ source: 'research', verified: false, sourceUrl: 'https://x.example/q' });
    expect(value).not.toHaveProperty('source_url');
  });

  it('takes the id from the file name when the front matter has none', () => {
    expect(parseQuestion(src('questions/a/Rate Limiter.md', questionMd())).value?.id).toBe('rate-limiter');
  });

  it('takes the title from the first line of the text, without heading marks, when there is no title', () => {
    const { value } = parseQuestion(src('questions/q.md', questionMd({}, '\n## Design a rate limiter\n\nFor a public API.')));

    expect(value?.title).toBe('Design a rate limiter');
  });

  it('shortens a long first line to 120 characters for the title', () => {
    const { value } = parseQuestion(src('questions/q.md', questionMd({}, 'word '.repeat(60))));

    expect(value?.title).toHaveLength(120);
    expect(value?.title.endsWith('…')).toBe(true);
  });

  it('prefers an explicit title', () => {
    expect(parseQuestion(src('questions/q.md', questionMd({ title: 'Short' }))).value?.title).toBe('Short');
  });

  it('defaults the source to mine for library files and built-in for built-in files', () => {
    expect(parseQuestion(src('questions/q.md', questionMd())).value?.source).toBe('mine');
    expect(parseQuestion(src('questions/q.md', questionMd(), 'built-in')).value?.source).toBe('built-in');
    expect(parseQuestion(src('questions/q.md', questionMd({ source: 'imported' }))).value?.source).toBe('imported');
  });

  it('treats empty YAML values as missing', () => {
    const text = '---\ncategory: behavioral\nsubcategory: conflict\ntags:\n---\nQuestion?\n';

    expect(parseQuestion(src('questions/q.md', text)).value?.tags).toEqual([]);
  });

  it('reports an empty question text on the field text', () => {
    const { value, issues } = parseQuestion(src('questions/q.md', questionMd({}, '   ')));

    expect(value).toBeUndefined();
    expect(issues).toEqual([expect.objectContaining({ file: '/root/questions/q.md', field: 'text' })]);
  });

  it('reports a file without front matter', () => {
    const { issues } = parseQuestion(src('questions/q.md', 'Just a question?'));

    expect(issues).toEqual([expect.objectContaining({ field: '(file)', message: expect.stringContaining('front matter') })]);
  });

  it('reports front matter that is not valid YAML', () => {
    const { issues } = parseQuestion(src('questions/q.md', '---\ncategory: [behavioral\n---\nText\n'));

    expect(issues).toEqual([expect.objectContaining({ field: '(file)', message: expect.stringContaining('not valid YAML') })]);
  });

  it('reports front matter that is a list instead of key: value pairs', () => {
    expect(parseQuestion(src('questions/q.md', '---\n- a\n- b\n---\nText\n')).issues[0]?.field).toBe('(file)');
  });

  it('reports every schema problem plus an id that cannot be derived', () => {
    const { issues } = parseQuestion(src('questions/---.md', questionMd({ tracks: ['manager'], difficulty: 'x' })));

    expect(issues.map((i) => i.field)).toEqual(['tracks.0', 'difficulty', 'id']);
  });
});

describe('YAML files', () => {
  it('parses the taxonomy and the scale', () => {
    expect(parseTaxonomy(src('taxonomy.yaml', TAXONOMY_YAML)).value?.categories).toHaveLength(2);
    expect(parseScale(src('scale.yaml', SCALE_YAML)).value?.tracks.ic.levels).toHaveLength(2);
  });

  it('reports a YAML file that cannot be parsed', () => {
    expect(parseTaxonomy(src('taxonomy.yaml', 'categories: [\n')).issues[0]).toMatchObject({ field: '(file)' });
  });

  it('reports an empty YAML file on the whole file', () => {
    expect(parseScale(src('scale.yaml', '')).issues[0]).toMatchObject({ field: '(file)' });
  });

  it('parses a rubric with its id from the file name', () => {
    const text = stringify({ name: 'Behavioral', categories: ['behavioral'], dimensions: [{ id: 'structure', name: 'Structure', description: 'STAR.' }] });

    expect(parseRubric(src('rubrics/behavioral.yaml', text)).value).toMatchObject({ id: 'behavioral', name: 'Behavioral', path: 'rubrics/behavioral.yaml' });
  });

  it('parses a collection with defaults and reports a missing name', () => {
    expect(parseCollection(src('collections/loop.yaml', stringify({ name: 'Loop', questions: ['a'] }))).value).toMatchObject({ id: 'loop', kind: 'hand' });
    expect(parseCollection(src('collections/loop.yaml', stringify({ questions: ['a'] }))).issues[0]).toMatchObject({ field: 'name', message: 'Required.' });
  });
});

describe('parsePersona', () => {
  it('reads front matter and keeps the body as the description', () => {
    const text = markdown({ name: 'Bar raiser', kind: 'interviewer', pushback: 'high' }, 'Probes every claim.');

    expect(parsePersona(src('personas/bar-raiser.md', text)).value).toMatchObject({ id: 'bar-raiser', pushback: 'high', description: 'Probes every claim.' });
  });
});

describe('parseFrontMatter memo (034: the larger coding bank loads in every snapshot)', () => {
  it('gives the same values for the same text, never the same objects, so a caller cannot change a later result', () => {
    const text = '---\nid: q\ntags: [a, b]\ncoding:\n  hidden: [{ args: [[1, 2]], expected: 3 }]\n---\nBody';
    const first = parseFrontMatter(text);
    const second = parseFrontMatter(text);
    expect(second).toEqual(first);
    if (!first.ok || !second.ok) throw new Error('expected front matter');
    expect(second.data).not.toBe(first.data);
    (first.data.tags as string[]).push('changed');
    expect(parseFrontMatter(text)).toEqual({ ok: true, data: { id: 'q', tags: ['a', 'b'], coding: { hidden: [{ args: [[1, 2]], expected: 3 }] } }, body: 'Body' });
  });

  it('still reports bad YAML each time', () => {
    expect(parseFrontMatter('---\nid: [\n---\nx')).toMatchObject({ ok: false });
    expect(parseFrontMatter('---\nid: [\n---\nx')).toMatchObject({ ok: false });
  });
});
