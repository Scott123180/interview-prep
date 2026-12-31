import { describe, expect, it } from 'vitest';
import { type AttemptFile, readAttempt, renderAttempt } from './file.ts';

const ATTEMPT: AttemptFile = {
  id: '2026-12-31-solo-coding-merge-meetings',
  started: '2026-12-31T09:00:00.000Z',
  status: 'completed',
  level: 'staff',
  question: 'coding-merge-meetings',
  solo: {
    language: 'python', timer: 'countdown', time_ms: 845_000, runs: 3, submits: 1,
    solved: { at_ms: 845_000, language: 'python', first_submit: true, passed: 2, total: 2, hidden_passed: 7, hidden_total: 7 },
    hints: [{ rung: 1, at_ms: 120_000, text: 'Sort by start first.' }],
    approach_at_ms: 200_000, reference_at_ms: 900_000,
    review: { summary: 'Correct.', verdict: 'correct', complexity: { time: 'O(n log n)', space: 'O(n)', matches: true, note: '' }, comments: [{ line: 2, text: 'Good.' }], at: '2026-12-31T09:20:00.000Z', ai: { provider: 'fake', model: 'm', effort: 'high' } },
  },
};

describe('attempt file', () => {
  it('reads back every field it wrote, with a readable heading', () => {
    const text = renderAttempt(ATTEMPT, 'Merge overlapping meetings');
    expect(text).toContain('type: solo-coding');
    expect(text).not.toContain('persona');
    expect(text.trimEnd().endsWith('# Solo coding · Merge overlapping meetings')).toBe(true);
    expect(readAttempt(text, '/lib/sessions/x/session.md')).toEqual({ ok: true, attempt: ATTEMPT });
  });

  it('leaves out fields that are not set', () => {
    const fresh: AttemptFile = { ...ATTEMPT, status: 'active', solo: { language: 'go', timer: 'off', time_ms: 0, runs: 0, submits: 0, hints: [] } };
    const text = renderAttempt(fresh, 'T');
    expect(text).not.toContain('solved');
    expect(readAttempt(text, 'f')).toEqual({ ok: true, attempt: fresh });
  });

  it('names the file and field of a bad attempt', () => {
    const text = renderAttempt(ATTEMPT, 'T').replace('timer: countdown', 'timer: hourglass');
    expect(readAttempt(text, '/f.md')).toMatchObject({ ok: false, issue: { file: '/f.md', field: 'solo.timer' } });
  });

  it('refuses an interview session as an attempt', () => {
    const text = renderAttempt(ATTEMPT, 'T').replace('type: solo-coding', 'type: coding');
    expect(readAttempt(text, '/f.md')).toMatchObject({ ok: false, issue: { field: 'solo' } });
  });
});
