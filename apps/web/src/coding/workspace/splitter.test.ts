import { describe, expect, it } from 'vitest';
import { clampSplit, keyStep, readSizes, SPLITS, writeSizes } from './splitter.ts';

const memory = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

describe('splitter rules', () => {
  it('keeps each split inside its limits', () => {
    expect(clampSplit(SPLITS.problem, 10)).toBe(25);
    expect(clampSplit(SPLITS.problem, 80)).toBe(60);
    expect(clampSplit(SPLITS.console, 40.4)).toBe(40.4);
    expect(clampSplit(SPLITS.console, Number.NaN)).toBe(30);
  });

  it('steps by 5% with the arrow keys and jumps with Home and End', () => {
    expect(keyStep(SPLITS.problem, 38, 'ArrowRight')).toBe(43);
    expect(keyStep(SPLITS.problem, 38, 'ArrowLeft')).toBe(33);
    expect(keyStep(SPLITS.problem, 58, 'ArrowRight')).toBe(60);
    expect(keyStep(SPLITS.problem, 38, 'Home')).toBe(25);
    expect(keyStep(SPLITS.problem, 38, 'End')).toBe(60);
    // The console's bar: up makes the console taller.
    expect(keyStep(SPLITS.console, 30, 'ArrowUp')).toBe(35);
    expect(keyStep(SPLITS.console, 30, 'ArrowDown')).toBe(25);
    expect(keyStep(SPLITS.problem, 38, 'a')).toBeUndefined();
  });

  it('keeps sizes per kind and clamps what it reads back', () => {
    const storage = memory();
    expect(readSizes(storage, 'round')).toEqual({ problem: 38, console: 30 });
    writeSizes(storage, 'round', { problem: 50, console: 45 });
    expect(readSizes(storage, 'round')).toEqual({ problem: 50, console: 45 });
    expect(readSizes(storage, 'solo')).toEqual({ problem: 38, console: 30 });
    // The system design round (037) keeps its own sizes: its notes pane is not the console.
    expect(readSizes(storage, 'design')).toEqual({ problem: 38, console: 30 });
    writeSizes(storage, 'design', { problem: 30, console: 50 });
    expect(readSizes(storage, 'design')).toEqual({ problem: 30, console: 50 });
    expect(readSizes(storage, 'round')).toEqual({ problem: 50, console: 45 });
    storage.setItem('interview-prep.workspace.solo', '{"problem": 99, "console": "x"}');
    expect(readSizes(storage, 'solo')).toEqual({ problem: 60, console: 30 });
    storage.setItem('interview-prep.workspace.solo', 'not json');
    expect(readSizes(storage, 'solo')).toEqual({ problem: 38, console: 30 });
  });
});
