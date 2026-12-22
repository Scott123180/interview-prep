import { describe, expect, it } from 'vitest';
import { rank } from './score.ts';
import { context, fact, item, planBody, roleRounds, row } from './testing.ts';

const reasonsOf = (ctx: ReturnType<typeof context>) => rank(ctx)[0]!.reasons;

describe('template reasons', () => {
  it('names the round and how far away it is', () => {
    const roles = [roleRounds('kestrel', [{ name: 'Recruiter screen', date: '2026-12-23', done: false }])];
    expect(reasonsOf(context({ roles }))[0]).toBe('Kestrel Health’s Recruiter screen is tomorrow (Dec 23).');
    const later = [roleRounds('kestrel', [{ name: 'Recruiter screen', date: '2026-12-25', done: false }])];
    expect(reasonsOf(context({ roles: later }))[0]).toBe('Kestrel Health’s Recruiter screen is in 3 days (Dec 25).');
    const today = [roleRounds('kestrel', [{ name: 'Recruiter screen', date: '2026-12-22', done: false }])];
    expect(reasonsOf(context({ roles: today }))[0]).toBe('Kestrel Health’s Recruiter screen is today.');
  });

  it('says when the plan has it', () => {
    const at = (day: Parameters<typeof item>[1]) => reasonsOf(context({ plan: planBody([item('i1', { layer: 'kestrel', ...day })]) }))[0];
    expect(at({ day: 'tue' })).toBe('It’s on your plan for today.');
    expect(at({ day: 'mon' })).toBe('It was planned for Mon and is still to do.');
    expect(at({ day: 'sat' })).toBe('It’s on this week’s plan for Sat.');
    expect(at({ day: null })).toBe('It’s on this week’s plan.');
  });

  it('names a weak dimension with its score and session date', () => {
    const facts = [fact('s1', { day: '2026-12-18', started: '2026-12-18T10:00:00.000Z', type: 'behavioral', score: 2, dimensions: [{ id: 'specifics', name: 'Specifics', score: 2 }] })];
    expect(reasonsOf(context({ facts }))[0]).toBe('Specifics scored 2 of 5 in your Behavioral session on Dec 18.');
  });

  it('names a never-practiced question, the readiness label and the foundation floor', () => {
    const plan = planBody([], { readiness: [row({ label: 'needs-work' })] });
    expect(reasonsOf(context({ plan }))).toEqual(['You haven’t practiced this question yet.', 'Behavioral readiness: Needs work.']);
    const floor = planBody([item('i1', { day: 'sat' })]);
    expect(reasonsOf(context({ plan: floor }))).toEqual(['It’s on this week’s plan for Sat.', 'It keeps the foundation at 25% or more of this week.']);
  });

  it('keeps at most three reasons', () => {
    const roles = [roleRounds('kestrel', [{ name: 'Onsite', date: '2026-12-23', done: false }])];
    const plan = planBody([item('i1', { layer: 'kestrel', also: ['foundation'], round: 'Onsite', day: 'tue' })], { readiness: [row({ layer: 'kestrel', label: 'almost' })] });
    expect(reasonsOf(context({ plan, roles }))).toHaveLength(3);
  });
});
