import { describe, expect, it } from 'vitest';
import { createBlockFilter, readBlock } from './block.ts';

function run(pieces: string[]) {
  const filter = createBlockFilter();
  const shown = pieces.map((p) => filter.push(p)).join('');
  const end = filter.end();
  return { shown: shown + end.flush, end };
}

const BLOCK = '{"summary":"Lighter week","changes":[{"op":"drop","item":"i5"}]}';

describe('createBlockFilter', () => {
  it('passes a reply without a block straight through', () => {
    expect(run(['Keep ', 'going.'])).toMatchObject({ shown: 'Keep going.', end: { text: 'Keep going.', block: null } });
  });

  it('holds back a marker split across pieces and never shows the block', () => {
    const result = run(['Here is the change. <pla', 'n-change>\n', BLOCK, '\n</plan-', 'change>']);
    expect(result.shown).toBe('Here is the change. ');
    expect(result.end.text).toBe('Here is the change.');
    expect(result.end.block).toEqual({ body: `\n${BLOCK}\n`, closed: true });
  });

  it('shows a held tail that turned out not to be the marker', () => {
    expect(run(['a < b and <p', 'lease'])).toMatchObject({ shown: 'a < b and <please' });
    expect(run(['ends with <pl'])).toMatchObject({ shown: 'ends with <pl', end: { block: null } });
  });

  it('keeps text after the block as reply text', () => {
    const result = run([`Try this.<plan-change>${BLOCK}</plan-change> Tell me if it fits.`]);
    expect(result.shown).toBe('Try this. Tell me if it fits.');
    expect(result.end.text).toBe('Try this. Tell me if it fits.');
  });

  it('reports a block without its end marker', () => {
    expect(run(['Change:<plan-change>{"summary"']).end.block).toEqual({ body: '{"summary"', closed: false });
  });

  it('uses only the first block and drops a second one', () => {
    const result = run([`A<plan-change>${BLOCK}</plan-change>B<plan-change>{}</plan-change>C`]);
    expect(result.end.text).toBe('ABC');
    expect(result.end.block?.body).toBe(BLOCK);
  });
});

describe('readBlock', () => {
  it('reads a valid block', () => {
    expect(readBlock({ body: BLOCK, closed: true })).toEqual({ ok: true, block: { summary: 'Lighter week', changes: [{ op: 'drop', item: 'i5' }] } });
  });

  it('refuses an unclosed block, bad JSON and a schema failure', () => {
    expect(readBlock({ body: BLOCK, closed: false }).ok).toBe(false);
    expect(readBlock({ body: '{summary: x}', closed: true }).ok).toBe(false);
    expect(readBlock({ body: '{"summary":"x","changes":[{"op":"fly"}]}', closed: true }).ok).toBe(false);
  });

  it('reads JSON wrapped in a code fence', () => {
    expect(readBlock({ body: `\n\`\`\`json\n${BLOCK}\n\`\`\`\n`, closed: true }).ok).toBe(true);
  });
});
