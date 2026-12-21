import { describe, expect, it } from 'vitest';
import { baseId, firstFree } from './ids.ts';

describe('baseId', () => {
  it('makes an id from a name', () => {
    expect(baseId('Handling a Missed Deadline?')).toBe('handling-a-missed-deadline');
  });

  it('cuts long ids at a word boundary under 60 characters', () => {
    const id = baseId('Tell me about a time you had to deliver difficult feedback to a senior engineer on your team');

    expect(id.length).toBeLessThanOrEqual(60);
    expect(id).toBe('tell-me-about-a-time-you-had-to-deliver-difficult-feedback');
  });

  it('cuts a single long word hard', () => {
    expect(baseId('a'.repeat(80))).toBe('a'.repeat(60));
  });

  it('returns an empty id when the name has no letters or digits', () => {
    expect(baseId('???')).toBe('');
  });
});

describe('firstFree', () => {
  it('keeps the base when it is free', async () => {
    expect(await firstFree('loop', () => false)).toBe('loop');
  });

  it('adds the first free numeric suffix', async () => {
    const taken = new Set(['loop', 'loop-2']);

    expect(await firstFree('loop', (id) => taken.has(id))).toBe('loop-3');
  });

  it('accepts an asynchronous check', async () => {
    expect(await firstFree('loop', async (id) => id === 'loop')).toBe('loop-2');
  });
});
