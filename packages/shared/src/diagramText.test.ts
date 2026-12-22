import { describe, expect, it } from 'vitest';
import { arrow, frame, shape, text, urlShortener } from './diagramText.fixtures.ts';
import { DIAGRAM_TEXT_MAX, EMPTY_DIAGRAM, serializeDiagram } from './diagramText.ts';

const lineOf = (out: string, prefix: string) => out.split('\n').find((l) => l.startsWith(prefix));

describe('serializeDiagram', () => {
  it('describes an empty scene as empty', () => {
    expect(serializeDiagram([])).toBe(EMPTY_DIAGRAM);
  });

  it('turns the architecture example into components, connections and notes', () => {
    expect(serializeDiagram(urlShortener())).toBe(
      [
        'Components: Client; Load balancer; Redirect service; Cache (Redis); KV store',
        'Connections: Client → Load balancer; Load balancer → Redirect service; Redirect service → Cache (Redis); Cache (Redis) ⇢ KV store (on miss)',
        'Notes on canvas: "p99 < 50 ms"',
      ].join('\n'),
    );
  });

  it('gives the same text for the same scene, whatever the shapes positions', () => {
    const moved = urlShortener().map((e) => (e.id === 'client' ? { ...e, x: 999, y: -40 } : e));
    expect(serializeDiagram(moved)).toBe(serializeDiagram(urlShortener()));
  });

  it('uses free text placed on top of an unbound box as its label', () => {
    const out = serializeDiagram([...shape('box', 0, 0), text('t', 'Queue', 30, 30)]);
    expect(lineOf(out, 'Components:')).toBe('Components: Queue');
    expect(out).not.toContain('Notes on canvas');
  });

  it('snaps an unbound arrow end to the nearest shape within reach', () => {
    const scene = [...shape('a', 0, 0, { label: 'API' }), ...shape('b', 400, 0, { label: 'DB' }), ...arrow('x', [170, 40], [380, 40])];
    expect(lineOf(serializeDiagram(scene), 'Connections:')).toBe('Connections: API → DB');
  });

  it('lists an end that reaches no shape as unconnected', () => {
    const scene = [...shape('a', 0, 0, { label: 'API' }), ...arrow('x', [160, 40], [600, 600], { start: 'a' })];
    expect(lineOf(serializeDiagram(scene), 'Connections:')).toBe('Connections: API → (unconnected)');
  });

  it('counts arrows connected at neither end, with their labels', () => {
    const scene = [...shape('a', 0, 0, { label: 'API' }), ...arrow('x', [500, 500], [700, 700], { label: 'writes' }), ...arrow('y', [900, 900], [990, 990])];
    expect(lineOf(serializeDiagram(scene), 'Unconnected arrows:')).toBe('Unconnected arrows: 2 ("writes")');
  });

  it('writes dashed, two-headed, headless and reversed arrows with their own symbols', () => {
    const base = [...shape('a', 0, 0, { label: 'A' }), ...shape('b', 400, 0, { label: 'B' })];
    const connect = (options: NonNullable<Parameters<typeof arrow>[3]>) => lineOf(serializeDiagram([...base, ...arrow('x', [160, 40], [400, 40], { start: 'a', end: 'b', ...options })]), 'Connections:');
    expect(connect({ strokeStyle: 'dotted' })).toBe('Connections: A ⇢ B');
    expect(connect({ startArrowhead: 'arrow' })).toBe('Connections: A ↔ B');
    expect(connect({ endArrowhead: null })).toBe('Connections: A — B');
    expect(connect({ startArrowhead: 'triangle', endArrowhead: null })).toBe('Connections: B → A');
  });

  it('treats a line as a connection only when both ends reach shapes', () => {
    const base = [...shape('a', 0, 0, { label: 'A' }), ...shape('b', 400, 0, { label: 'B' })];
    expect(lineOf(serializeDiagram([...base, ...arrow('l', [160, 40], [400, 40], { type: 'line' })]), 'Connections:')).toBe('Connections: A — B');
    expect(serializeDiagram([...base, ...arrow('l', [160, 40], [300, 600], { type: 'line' })])).not.toContain('Connections');
  });

  it('turns frames and groups of components into boundaries; the group name text is not a note', () => {
    const scene = [
      frame('f', 'Data tier', 0, 0, 600, 300),
      ...shape('c', 20, 20, { label: 'Cache', frameId: 'f' }),
      ...shape('k', 300, 20, { label: 'KV store', frameId: 'f' }),
      ...shape('w1', 0, 500, { label: 'Worker A', groupIds: ['g'] }),
      ...shape('w2', 200, 500, { label: 'Worker B', groupIds: ['g'] }),
      text('gname', 'Workers', 0, 470, { groupIds: ['g'] }),
    ];
    const out = serializeDiagram(scene);
    expect(lineOf(out, 'Boundaries:')).toBe('Boundaries: Data tier [Cache; KV store]; Workers [Worker A; Worker B]');
    expect(out).not.toContain('Notes on canvas');
  });

  it('names an unnamed frame and an unnamed group by their order', () => {
    const scene = [frame('f', null, 0, 0, 400, 300), ...shape('c', 20, 20, { label: 'Cache', frameId: 'f' }), ...shape('w1', 0, 500, { label: 'A', groupIds: ['inner', 'outer'] }), ...shape('w2', 200, 500, { label: 'B', groupIds: ['outer'] })];
    expect(lineOf(serializeDiagram(scene), 'Boundaries:')).toBe('Boundaries: Frame 1 [Cache]; Group 1 [A; B]');
  });

  it('tells duplicate labels apart', () => {
    expect(lineOf(serializeDiagram([...shape('a', 0, 0, { label: 'Cache' }), ...shape('b', 0, 300, { label: 'Cache' })]), 'Components:')).toBe('Components: Cache; Cache (2)');
  });

  it('names unlabeled shapes only when a connection needs them, and counts the rest', () => {
    const scene = [...shape('a', 0, 0, { label: 'API' }), ...shape('u', 400, 0, { type: 'ellipse' }), ...shape('v', 0, 400), ...arrow('x', [160, 40], [400, 40], { start: 'a', end: 'u' })];
    const out = serializeDiagram(scene);
    expect(lineOf(out, 'Components:')).toBe('Components: API; Unlabeled ellipse 1');
    expect(lineOf(out, 'Connections:')).toBe('Connections: API → Unlabeled ellipse 1');
    expect(lineOf(out, 'Unlabeled shapes:')).toBe('Unlabeled shapes: 1');
  });

  it('ignores deleted elements and skips malformed ones', () => {
    const scene = [...shape('a', 0, 0, { label: 'API', isDeleted: true }), { id: 'bad', type: 'rectangle', x: 'nope' }, null, 'text', ...shape('b', 0, 300, { label: 'DB' })];
    expect(serializeDiagram(scene)).toBe('Components: DB');
  });

  it('counts images as not read', () => {
    expect(serializeDiagram([{ id: 'i', type: 'image', x: 0, y: 0, width: 10, height: 10, isDeleted: false }])).toBe('Images: 1 (not read)');
  });

  it('collapses whitespace in labels and cuts long ones', () => {
    const out = serializeDiagram(shape('a', 0, 0, { label: `Very\n  long ${'x'.repeat(80)}` }));
    expect(lineOf(out, 'Components:')).toBe(`Components: Very long ${'x'.repeat(50)}…`);
  });

  it('caps long lists with a count of what was left out', () => {
    const scene = Array.from({ length: 70 }, (_, i) => shape(`s${i}`, i * 200, 0, { label: `S${i}` })).flat();
    expect(lineOf(serializeDiagram(scene), 'Components:')).toMatch(/; S59; … \(\+10 more\)$/);
  });

  it('keeps the whole text within the limit with a cut notice', () => {
    const notes = Array.from({ length: 20 }, (_, i) => text(`n${i}`, `${i} ${'word '.repeat(60)}`, i * 1000, 5000));
    const scene = [...Array.from({ length: 60 }, (_, i) => shape(`s${i}`, i * 200, 0, { label: `Service ${'z'.repeat(50)} ${i}` })).flat(), ...notes];
    const out = serializeDiagram(scene);
    expect(out.length).toBeLessThanOrEqual(DIAGRAM_TEXT_MAX + 100);
    expect(out).toMatch(/limited to 4,000 characters\)$/);
  });
});
