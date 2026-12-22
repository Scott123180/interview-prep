import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { appendChangeLine, readChangeLog } from './changeLog.ts';

const tempDir = useTempDir();
const AT = '2026-12-21T10:00:00.000Z';
const apply = { id: 'c1', at: AT, item: 'i1', suggestion: 's1', role: 'larkspur', type: 'stage' as const, summary: 'Moved', before: 'applied', after: 'screening' };

describe('change log', () => {
  it('reads apply and undo lines, marks undone changes and gives the next id', () => {
    const text = [JSON.stringify(apply), '', JSON.stringify({ ...apply, id: 'c2' }), JSON.stringify({ id: 'c3', at: AT, undo: 'c1' })].join('\n');
    const log = readChangeLog(text, 'changes.jsonl');
    expect(log.applies.map((a) => a.id)).toEqual(['c1', 'c2']);
    expect(log.undone.get('c1')).toBe(AT);
    expect(log.undone.has('c2')).toBe(false);
    expect(log.nextId).toBe('c4');
    expect(log.issues).toEqual([]);
  });

  it('skips and reports bad lines by number', () => {
    const log = readChangeLog(`${JSON.stringify(apply)}\nnot json\n{"id":"c9"}\n`, 'changes.jsonl');
    expect(log.applies).toHaveLength(1);
    expect(log.issues.map((i) => i.field)).toEqual(['line 2', 'line 3']);
    expect(log.nextId).toBe('c2');
  });

  it('starts at c1 for an empty log', () => {
    expect(readChangeLog('', 'f').nextId).toBe('c1');
  });

  it('appends a line, creating the file and starting a new line after a hand edit', async () => {
    const file = join(await tempDir(), 'changes.jsonl');
    await appendChangeLine(file, apply);
    await writeFile(file, (await readFile(file, 'utf8')).trimEnd());
    await appendChangeLine(file, { id: 'c2', at: AT, undo: 'c1' });
    expect((await readFile(file, 'utf8')).split('\n')).toEqual([JSON.stringify(apply), JSON.stringify({ id: 'c2', at: AT, undo: 'c1' }), '']);
  });
});
