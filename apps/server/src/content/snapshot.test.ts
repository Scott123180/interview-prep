import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { useTempDir } from '../test-helpers.ts';
import { buildSnapshot } from './snapshot.ts';
import { markdown, questionMd, writeBuiltIn, writeTree } from './testing.ts';

const tempDir = useTempDir();

async function roots(builtIn: Record<string, string> = {}, library?: Record<string, string>) {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  const libraryDir = join(dir, 'library');
  await writeBuiltIn(builtInDir, builtIn);
  if (library) await writeTree(libraryDir, library);
  return { builtInDir, libraryDir };
}

const ids = (s: { questions: readonly { id: string }[] }) => s.questions.map((q) => q.id);

describe('buildSnapshot: built-in content only (US1)', () => {
  it('loads taxonomy, scale and questions with no issues when the library is missing', async () => {
    const r = await roots({
      'questions/behavioral/conflict/peer.md': questionMd({ id: 'peer' }),
      'questions/coding/graphs/build-order.md': questionMd({ id: 'build-order', category: 'coding', subcategory: 'graphs' }),
    });

    const snapshot = await buildSnapshot(r);

    expect(snapshot.taxonomy.categories.map((c) => c.id)).toEqual(['behavioral', 'coding']);
    expect(snapshot.scale.tracks.em.levels.map((l) => l.id)).toEqual(['em', 'senior_em']);
    expect(snapshot.issues).toEqual([]);
    expect(snapshot.questions[0]).toMatchObject({
      id: 'peer',
      source: 'built-in',
      origin: 'built-in',
      path: 'questions/behavioral/conflict/peer.md',
      file: join(r.builtInDir, 'questions/behavioral/conflict/peer.md'),
    });
  });

  it('orders questions by taxonomy category, then subcategory, then title', async () => {
    const r = await roots({
      'questions/1.md': questionMd({ id: 'code', category: 'coding', subcategory: 'graphs', title: 'A' }),
      'questions/2.md': questionMd({ id: 'fail', subcategory: 'failure', title: 'A' }),
      'questions/3.md': questionMd({ id: 'conflict-b', title: 'B' }),
      'questions/4.md': questionMd({ id: 'conflict-a', title: 'a' }),
    });

    expect(ids(await buildSnapshot(r))).toEqual(['conflict-a', 'conflict-b', 'fail', 'code']);
  });

  it('gives the same result when rebuilt from the same files', async () => {
    const r = await roots({ 'questions/a.md': questionMd({ id: 'a' }), 'questions/b.md': questionMd({ id: 'b', tracks: ['x'] }) });

    const [first, second] = [await buildSnapshot(r), await buildSnapshot(r)];

    expect({ ...second, loadedAt: undefined }).toEqual({ ...first, loadedAt: undefined });
  });
});

describe('buildSnapshot: library merge (US2)', () => {
  it('lists library questions with origin library and source mine, next to built-in ones', async () => {
    const r = await roots({ 'questions/a.md': questionMd({ id: 'a' }) }, { 'questions/behavioral/conflict/mine.md': questionMd() });

    const snapshot = await buildSnapshot(r);

    expect(snapshot.questions.map((q) => [q.id, q.origin, q.source])).toEqual([
      ['a', 'built-in', 'built-in'],
      ['mine', 'library', 'mine'],
    ]);
  });

  it('replaces a built-in question with the library question of the same id', async () => {
    const r = await roots({ 'questions/a.md': questionMd({ id: 'a' }, 'Built in?') }, { 'questions/a.md': questionMd({ id: 'a' }, 'Mine?') });

    const snapshot = await buildSnapshot(r);

    expect(snapshot.questions.map((q) => q.text)).toEqual(['Mine?']);
  });

  it('extends the taxonomy from the library so library questions can use new categories', async () => {
    const taxonomy = stringify({ categories: [{ id: 'product-sense', name: 'Product sense', subcategories: [{ id: 'metrics', name: 'Metrics' }] }] });
    const r = await roots({}, { 'taxonomy.yaml': taxonomy, 'questions/q.md': questionMd({ category: 'product-sense', subcategory: 'metrics' }) });

    const snapshot = await buildSnapshot(r);

    expect(snapshot.taxonomy.categories.map((c) => c.id)).toEqual(['behavioral', 'coding', 'product-sense']);
    expect(ids(snapshot)).toEqual(['q']);
    expect(snapshot.issues).toEqual([]);
  });

  it('uses a valid library scale instead of the built-in one', async () => {
    const scale = stringify({
      tracks: { em: { name: 'M', levels: [{ id: 'm1', name: 'M1', summary: 's' }] }, ic: { name: 'I', levels: [{ id: 'l5', name: 'L5', summary: 's' }] } },
    });
    const r = await roots({}, { 'scale.yaml': scale, 'questions/q.md': questionMd({ levels: ['l5'] }) });

    const snapshot = await buildSnapshot(r);

    expect(snapshot.scale.tracks.ic.levels.map((l) => l.id)).toEqual(['l5']);
    expect(ids(snapshot)).toEqual(['q']);
  });
});

describe('buildSnapshot: issues by file and field (US3)', () => {
  it('keeps valid files and reports each broken one, sorted by file then field', async () => {
    const r = await roots(
      {},
      {
        'questions/ok.md': questionMd(),
        'questions/b-category.md': questionMd({ category: 'behavioural' }),
        'questions/a-yaml.md': '---\ncategory: [x\n---\nText\n',
        'questions/c-track.md': questionMd({ tracks: ['manager'], difficulty: 'x' }),
      },
    );

    const snapshot = await buildSnapshot(r);

    expect(ids(snapshot)).toEqual(['ok']);
    expect(snapshot.issues.map((i) => [i.file.slice(r.libraryDir.length + 1), i.field])).toEqual([
      ['questions/a-yaml.md', '(file)'],
      ['questions/b-category.md', 'category'],
      ['questions/c-track.md', 'difficulty'],
      ['questions/c-track.md', 'tracks.0'],
    ]);
  });

  it('keeps the built-in question when the library override of it is invalid', async () => {
    const r = await roots({ 'questions/a.md': questionMd({ id: 'a' }, 'Built in?') }, { 'questions/a.md': questionMd({ id: 'a', category: 'nope' }) });

    const snapshot = await buildSnapshot(r);

    expect(snapshot.questions.map((q) => q.text)).toEqual(['Built in?']);
    expect(snapshot.issues).toHaveLength(1);
  });

  it('reports two library files with the same id and keeps the first by path', async () => {
    const r = await roots({}, { 'questions/a/q.md': questionMd({ id: 'same' }, 'First?'), 'questions/b/q.md': questionMd({ id: 'same' }, 'Second?') });

    const snapshot = await buildSnapshot(r);

    expect(snapshot.questions.map((q) => q.text)).toEqual(['First?']);
    expect(snapshot.issues[0]).toMatchObject({ file: join(r.libraryDir, 'questions/b/q.md'), field: 'id' });
  });

  it('reports an invalid library taxonomy and scale and keeps the built-in ones', async () => {
    const r = await roots({}, { 'taxonomy.yaml': 'categories: 3\n', 'scale.yaml': 'tracks: [\n' });

    const snapshot = await buildSnapshot(r);

    expect(snapshot.taxonomy.categories).toHaveLength(2);
    expect(snapshot.scale.tracks.em.levels).toHaveLength(2);
    expect(snapshot.issues.map((i) => [i.file.slice(r.libraryDir.length + 1), i.field])).toEqual([
      ['scale.yaml', '(file)'],
      ['taxonomy.yaml', 'categories'],
    ]);
  });

  it('loads rubrics, personas and collections, checking their references', async () => {
    const rubric = stringify({ name: 'Behavioral', categories: ['behavioral'], dimensions: [{ id: 'structure', name: 'Structure', description: 'STAR' }] });
    const r = await roots(
      { 'rubrics/behavioral.yaml': rubric, 'personas/bar-raiser.md': markdown({ name: 'Bar raiser', kind: 'interviewer' }, 'Probes.') },
      {
        'questions/q.md': questionMd({ rubric: 'behavioral' }),
        'rubrics/broken.yaml': stringify({ name: 'B', categories: ['nope'], dimensions: [{ id: 'd', name: 'D', description: 'x' }] }),
        'collections/loop.yaml': stringify({ name: 'Loop', questions: ['q', 'gone'] }),
      },
    );

    const snapshot = await buildSnapshot(r);

    expect(snapshot.rubrics.map((x) => x.id)).toEqual(['behavioral']);
    expect(snapshot.personas.map((x) => x.id)).toEqual(['bar-raiser']);
    expect(snapshot.collections).toEqual([expect.objectContaining({ id: 'loop', questions: ['q'] })]);
    expect(ids(snapshot)).toEqual(['q']);
    expect(snapshot.issues.map((i) => [i.field, i.severity])).toEqual([
      ['questions.1', 'warning'],
      ['categories.0', 'error'],
    ]);
  });

  it('lets a library rubric replace the built-in one with the same id, and names the field of a broken one (007)', async () => {
    const builtIn = stringify({ name: 'Built-in', categories: ['behavioral'], dimensions: [{ id: 'a', name: 'A', description: 'x' }] });
    const mine = stringify({ name: 'Mine', categories: ['behavioral'], tracks: ['em'], dimensions: [{ id: 'b', name: 'B', description: 'y', signals: ['Shows it'] }] });
    const broken = stringify({ name: 'Broken', categories: ['behavioral'], dimensions: [{ id: 'c', description: 'z' }] });
    const r = await roots({ 'rubrics/behavioral.yaml': builtIn }, { 'rubrics/behavioral.yaml': mine, 'rubrics/broken.yaml': broken });

    const snapshot = await buildSnapshot(r);

    expect(snapshot.rubrics.map((x) => [x.id, x.name, x.tracks, x.dimensions[0]?.signals])).toEqual([['behavioral', 'Mine', ['em'], ['Shows it']]]);
    expect(snapshot.issues.map((i) => [i.file.endsWith('rubrics/broken.yaml'), i.field])).toEqual([[true, 'dimensions.0.name']]);
  });
});

