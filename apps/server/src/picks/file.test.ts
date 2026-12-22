import { describe, expect, it } from 'vitest';
import { basisOf, readPicks, renderPicks } from './file.ts';
import { fact, planBody } from './testing.ts';

const FILE = {
  day: '2026-12-22', not_today: ['round:kestrel:Screen'], generated_at: '2026-12-22T08:00:00.000Z', basis: '0123456789abcdef', wording: 'coach' as const,
  ai: { provider: 'claude' as const, model: 'claude-opus-5-5', effort: 'medium' as const }, picks: [{ key: 'item:i2', title: 'Pitch "why Kestrel" run', score: 92, parts: { base: 50, round: 42 }, reasons: ['Your screen is tomorrow.'] }],
};

describe('picks file', () => {
  it('renders readable YAML that reads back the same', () => {
    const text = renderPicks(FILE);
    expect(text).toContain('wording: coach');
    expect(readPicks(text)).toEqual(FILE);
  });

  it('reads a missing, broken or invalid file as absent', () => {
    expect(readPicks(undefined)).toBeNull();
    expect(readPicks('day: [')).toBeNull();
    expect(readPicks('day: yesterday\n')).toBeNull();
  });
});

describe('basisOf', () => {
  const input = { today: '2026-12-22', plan: planBody([]), facts: [fact('s1')], top: ['item:i1', 'item:i2'] };
  const basis = basisOf(input);

  it('is 16 hex characters and stable', () => {
    expect(basis).toMatch(/^[0-9a-f]{16}$/);
    expect(basisOf({ ...input })).toBe(basis);
  });

  it('changes with the day, the plan build, a finished or graded session and the top keys', () => {
    expect(basisOf({ ...input, today: '2026-12-23' })).not.toBe(basis);
    expect(basisOf({ ...input, plan: planBody([], { generatedAt: '2026-12-22T09:00:00.000Z' }) })).not.toBe(basis);
    expect(basisOf({ ...input, facts: [fact('s1'), fact('s2')] })).not.toBe(basis);
    expect(basisOf({ ...input, facts: [fact('s1', { score: 3 })] })).not.toBe(basis);
    expect(basisOf({ ...input, top: ['item:i2', 'item:i1'] })).not.toBe(basis);
  });

  it('ignores a running session and one without an answer', () => {
    expect(basisOf({ ...input, facts: [fact('s1'), fact('s2', { status: 'active' }), fact('s3', { answered: false })] })).toBe(basis);
  });
});
