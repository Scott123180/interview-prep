import { describe, expect, it } from 'vitest';
import { FakeProcess } from './fakeProcess.ts';
import { LineReader, ProcessTimeout, runToEnd } from './run.ts';

describe('runToEnd', () => {
  it('writes the input, closes stdin and collects every line', async () => {
    const proc = new FakeProcess({ stdout: ['a', 'b'] });
    const result = await runToEnd(proc, 'hello\n', 1000);
    expect(proc.stdin).toEqual(['hello\n']);
    expect(proc.inputEnded).toBe(true);
    expect(result).toEqual({ lines: ['a', 'b'], exit: { code: 0, notFound: false }, timedOut: false });
  });

  it('kills a process that runs past its deadline and says so', async () => {
    const proc = new FakeProcess({ stdout: ['partial'], hang: true });
    const result = await runToEnd(proc, '', 20);
    expect(proc.killed).toBe(true);
    expect(result.timedOut).toBe(true);
    expect(result.lines).toEqual(['partial']);
  });

  it('reports a missing executable', async () => {
    const result = await runToEnd(new FakeProcess({ notFound: true }), '', 1000);
    expect(result.exit.notFound).toBe(true);
  });
});

describe('LineReader', () => {
  it('reads one turn up to its last line and keeps the rest for the next turn', async () => {
    const proc = new FakeProcess({ turns: [['x1', 'END'], ['y1', 'END']] });
    const reader = new LineReader(proc);
    proc.write('turn 1\n');
    const first: string[] = [];
    for await (const line of reader.until((l) => l === 'END', 1000)) first.push(line);
    proc.write('turn 2\n');
    const second: string[] = [];
    for await (const line of reader.until((l) => l === 'END', 1000)) second.push(line);
    expect([first, second]).toEqual([['x1', 'END'], ['y1', 'END']]);
  });

  it('stops when the process ends before the last line', async () => {
    const proc = new FakeProcess({ stdout: ['only'] });
    const lines: string[] = [];
    for await (const line of new LineReader(proc).until(() => false, 1000)) lines.push(line);
    expect(lines).toEqual(['only']);
  });

  it('kills the process and throws ProcessTimeout when a turn takes too long', async () => {
    const proc = new FakeProcess({ hang: true });
    const read = async () => {
      for await (const line of new LineReader(proc).until(() => false, 20)) void line;
    };
    await expect(read()).rejects.toBeInstanceOf(ProcessTimeout);
    expect(proc.killed).toBe(true);
  });
});
