import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { rank } from './score.ts';
import { context, item, planBody, roleRounds } from './testing.ts';
import { applyAnswer, candidatesText, createWording } from './wording.ts';

const tempDir = useTempDir();
const ctx = context({
  plan: planBody([item('i1', { title: 'Pitch run', layer: 'kestrel', round: 'Recruiter screen', kind: 'mock', minutes: 30, day: 'tue' }), item('i2', { title: 'Story drill', day: 'sat', category: 'people-management' }), item('i3', { title: 'Values', day: 'sat', category: 'open-ended' })]),
  roles: [roleRounds('kestrel', [{ name: 'Recruiter screen', date: '2026-12-23', done: false }])],
});
const top = rank(ctx).slice(0, 3);

describe('the coach request', () => {
  it('lists the numbered candidates with what they are, who they are for and their facts', () => {
    const text = candidatesText(top, ctx);
    expect(text).toContain('## 1. Pitch run\nWhat: Mock · 30 min · from the plan\nFor: Kestrel Health · Recruiter screen on Dec 23\nFacts:\n- Kestrel Health’s Recruiter screen is tomorrow (Dec 23).');
    expect(text).toContain('## 2. Story drill');
    expect(text).toContain('For: the foundation (every role)');
  });
});

describe('applyAnswer', () => {
  const reasons = (n: number) => [`Reason ${n}.`];

  it('reorders by the coach’s numbers and takes its reasons', () => {
    const worded = applyAnswer({ picks: [{ number: 2, reasons: reasons(2) }, { number: 1, reasons: reasons(1) }, { number: 3, reasons: reasons(3) }] }, top)!;
    expect(worded.map((w) => [w.key, w.reasons[0]])).toEqual([[top[1]!.key, 'Reason 2.'], [top[0]!.key, 'Reason 1.'], [top[2]!.key, 'Reason 3.']]);
  });

  it('drops numbers above the candidates given', () => {
    const worded = applyAnswer({ picks: [{ number: 1, reasons: reasons(1) }, { number: 3, reasons: reasons(3) }, { number: 2, reasons: reasons(2) }] }, top.slice(0, 2))!;
    expect(worded.map((w) => w.key)).toEqual([top[0]!.key, top[1]!.key]);
  });

  it('refuses a duplicate or a missing number', () => {
    expect(applyAnswer({ picks: [{ number: 1, reasons: reasons(1) }, { number: 1, reasons: reasons(1) }, { number: 2, reasons: reasons(2) }] }, top)).toBeNull();
    expect(applyAnswer({ picks: [{ number: 1, reasons: reasons(1) }, { number: 2, reasons: reasons(2) }] }, top)).toBeNull();
  });
});

describe('createWording', () => {
  async function wording(answer: unknown) {
    const dir = await tempDir();
    const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: { complete: { 'coach/picks-system': answer } } });
    return createWording(ai);
  }

  it('makes one coach call and answers the worded candidates', async () => {
    const words = await wording({ picks: [{ number: 1, reasons: ['Tomorrow is the screen; run your pitch tonight.'] }, { number: 2, reasons: ['B.'] }, { number: 3, reasons: ['C.'] }] });
    const worded = await words.word(top, ctx);
    expect(worded[0]!.reasons).toEqual(['Tomorrow is the screen; run your pitch tonight.']);
  });

  it('fails as invalid output when the answer skips a candidate, and with the scripted failure', async () => {
    await expect((await wording({ picks: [{ number: 1, reasons: ['A.'] }] })).word(top, ctx)).rejects.toMatchObject({ kind: 'invalid_output' });
    await expect((await wording({ picks: [{ number: 1, reasons: ['x'.repeat(161)] }] })).word(top, ctx)).rejects.toMatchObject({ kind: 'invalid_output' });
    await expect((await wording({ fail: 'not_signed_in' })).word(top, ctx)).rejects.toMatchObject({ kind: 'not_signed_in' });
  });
});
