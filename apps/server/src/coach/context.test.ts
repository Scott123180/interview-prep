import type { Attempt, Question } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { BUDGETS, buildContext, fit } from './context.ts';
import { ALL_OFF, contextInput, inboxItem, offerView, PLAN_BODY, REPORT, roleDetail, SESSION } from './testing.ts';

const part = (built: ReturnType<typeof buildContext>, id: string) => built.parts.find((p) => p.id === id)!;

describe('fit (D-225)', () => {
  it('keeps units in order while they fit and counts the rest', () => {
    expect(fit(['aaaa', 'bbbb', 'cccc'], 9)).toEqual({ kept: ['aaaa', 'bbbb'], left: 1 });
  });

  it('cuts a first unit longer than the budget', () => {
    expect(fit(['abcdefgh', 'x'], 4)).toEqual({ kept: ['abc…'], left: 1 });
  });
});

describe('buildContext', () => {
  it('sends nothing but the messages when every source is off', () => {
    const built = buildContext(contextInput({ sources: ALL_OFF }));
    expect(built.text).toBe('');
    expect(built.line).toBe('Only your messages are sent.');
    expect(built.parts.map((p) => [p.id, p.on, p.available])).toEqual([['plan', false, true], ['roles', false, true], ['sessions', false, true], ['inbox', false, true], ['stories', false, true], ['offers', false, true]]);
  });

  it('lists the story bank by title with competencies, strength, last rehearsed and cut STAR parts (019)', () => {
    const stories = [{ title: 'On-call turnaround', competencies: ['Performance'], strength: 4, lastRehearsed: '2026-12-20', draft: false, parts: [{ label: 'Situation', text: 'Six-person team.' }, { label: 'Result', text: 'x'.repeat(400) }] }];
    const built = buildContext(contextInput({ sources: { ...ALL_OFF, stories: true }, stories }));
    expect(built.text).toContain('## Story bank\n- "On-call turnaround" · Performance · strength 4/5 · last rehearsed 2026-12-20\n  Situation: Six-person team.\n  Result: xxx');
    expect(built.text).not.toContain('x'.repeat(200));
    expect(part(built, 'stories')).toMatchObject({ on: true, available: true, detail: '1 story' });
    expect(built.line).toBe('Sent with your next message: story bank (1 story).');
  });

  it('lists the plan with item ids, states, the schedule and readiness', () => {
    const built = buildContext(contextInput({ sources: { ...ALL_OFF, plan: true } }));
    expect(built.text).toContain('## Prep plan\nToday: 2026-12-29. Plan from 2026-12-21 to 2027-01-10 (3 weeks), 240 minutes a week');
    expect(built.text).toContain('Schedule: Behind. 1 item missed (30 min).');
    expect(built.text).toContain('- i1 · Write stories · Foundation · drill · 30 min · Mon · to do (week 1, missed)');
    expect(built.text).toContain('- i3 · Design mock · Northwind Robotics · mock · 60 min · Sat · to do · System design · for Onsite');
    expect(built.text).toContain('Readiness: Northwind Robotics · Onsite · System design: not-measured (target 3.5)');
    expect(built.text).not.toContain('Write stories · Foundation · drill · 30 min · Mon · to do\n');
    expect(part(built, 'plan').detail).toBe('week 2 of 3, 5 items, 1 of 2 done this week, behind');
    expect(built.line).toBe('Sent with your next message: prep plan (week 2 of 3, 5 items, 1 of 2 done this week, behind).');
  });

  it('says there is no plan and sends none', () => {
    const built = buildContext(contextInput({ sources: { ...ALL_OFF, plan: true }, plan: null }));
    expect(part(built, 'plan').detail).toBe('no plan yet');
    expect(built.line).toBe('Only your messages are sent.');
  });

  it('adds the catch-up options for a check-in', () => {
    const built = buildContext(contextInput({ mode: 'check-in', plan: { body: PLAN_BODY, today: '2026-12-29', options: [{ label: 'Trim to essentials', summary: 'Drop 1 item.' }] } }));
    expect(built.text).toContain('Catch-up options the app offers: Trim to essentials: Drop 1 item.');
  });

  it('sends only the ticked roles, with rounds, confirmed themes and a short job description', () => {
    const northwind = roleDetail('northwind', 'Northwind Robotics', { jobDescription: 'Lead teams. '.repeat(200) });
    const confirmed = { ...northwind, themes: { status: 'confirmed' as const, themes: [{ name: 'Incident leadership', keywords: [], quote: null, setBy: 'ai' as const }], extractedWith: null, extractedAt: null, confirmedAt: null, jobDescriptionHash: null, leftOut: 0 } };
    const built = buildContext(contextInput({ sources: { ...ALL_OFF, roles: ['northwind'] }, roles: [confirmed] }));
    expect(built.text).toContain('Northwind Robotics · Senior EM · stage interviewing · their level M2\nRounds: Onsite 2027-01-14\nThemes: Incident leadership\nJob description: Lead teams.');
    expect(built.text.length).toBeLessThan(1200);
    expect(part(built, 'roles').detail).toBe('Northwind Robotics');
    expect(buildContext(contextInput({ sources: { ...ALL_OFF, roles: [] }, roles: [] })).line).toBe('Only your messages are sent.');
  });

  it('keeps the newest 10 sessions and counts the rest as left out', () => {
    const sessions = Array.from({ length: 12 }, (_, i) => ({ day: `2026-12-${String(20 - i).padStart(2, '0')}`, type: 'Behavioral', role: i === 0 ? 'Northwind Robotics' : null, round: i === 0 ? 'Onsite' : null, score: i === 0 ? 3.25 : null, weakest: i === 0 ? ['Specifics'] : [] }));
    const built = buildContext(contextInput({ sources: { ...ALL_OFF, sessions: true }, sessions }));
    expect(built.text).toContain('- 2026-12-20 · Behavioral · for Northwind Robotics (Onsite) · mean score 3.3/5 · weakest: Specifics');
    expect(built.text).not.toContain('2026-12-09');
    expect(part(built, 'sessions')).toMatchObject({ detail: '10 sessions', left: '2 older sessions left out' });
  });

  it('sends inbox items only when on, newest 5, with a short text', () => {
    const inbox = Array.from({ length: 6 }, (_, i) => inboxItem(`m${i}`, { text: 'x'.repeat(500) }));
    expect(buildContext(contextInput({ inbox })).text).not.toContain('Inbox items');
    const built = buildContext(contextInput({ sources: { ...ALL_OFF, inbox: true, stories: false }, inbox }));
    expect(built.text).toContain(`- 2026-12-20 · Email m0 (new). Text: ${'x'.repeat(199)}…`);
    expect(part(built, 'inbox')).toMatchObject({ detail: '5 items', left: '1 older item left out' });
  });

  it("sends a debrief's transcript and report as its subject", () => {
    const built = buildContext(contextInput({ mode: 'debrief', sources: ALL_OFF, subject: { kind: 'session', id: SESSION.id, label: 'Behavioral mock', session: SESSION, report: REPORT } }));
    expect(built.text).toContain('## The session to debrief\nSession 2026-12-09-behavioral: Behavioral mock, level Senior EM, interviewer Hiring manager, 2026-12-09.');
    expect(built.text).toContain('- Specifics: 2/5. No numbers.');
    expect(built.text).toContain('Next steps: Retell it with the result. Practice three conflict questions.');
    expect(built.text).toContain('Interviewer (Q1): Tell me about a disagreement.\nYou (Q1): I decided to bring data.');
    expect(built.line).toBe('Sent with your next message: this session (transcript and report).');
  });

  it('names a deleted subject and sends nothing for it', () => {
    const built = buildContext(contextInput({ mode: 'debrief', sources: ALL_OFF, subject: { kind: 'session', id: 'gone', label: 'gone', missing: true } }));
    expect(part(built, 'subject').detail).toBe('This session was deleted.');
    expect(built.text).toBe('');
  });

  it('sends a prep question with your newest 3 answers', () => {
    const question = { id: 'q1', title: 'Disagreement', text: 'Tell me about a disagreement.', followUps: ['What happened next?'], signals: ['A result'], pitfalls: [], references: [] } as unknown as Question;
    const attempt = (day: string, answer: string) => ({ startedAt: `${day}T10:00:00.000Z`, entries: [{ speaker: 'you', kind: 'answer', question: 1, text: answer }], review: { score: 3, comment: 'Add a number.', strengths: [], gaps: [], highlights: [] } }) as unknown as Attempt;
    const attempts = [attempt('2026-12-20', 'Newest'), attempt('2026-12-10', 'Middle'), attempt('2026-12-05', 'Older'), attempt('2026-12-01', 'Oldest')];
    const built = buildContext(contextInput({ mode: 'prep', sources: ALL_OFF, subject: { kind: 'question', id: 'q1', label: 'Disagreement', question, attempts } }));
    expect(built.text).toContain('Question: Disagreement\nTell me about a disagreement.\nLikely follow-ups: What happened next?\nStrong answers show: A result');
    expect(built.text).toContain('Your answer on 2026-12-20: Score 3/5. Add a number.\nNewest');
    expect(built.text).not.toContain('Oldest');
    expect(part(built, 'subject').detail).toBe('and your 3 earlier answers');
    expect(buildContext(contextInput({ mode: 'prep', sources: ALL_OFF, subject: { kind: 'question', id: 'q1', label: 'D', question, attempts: [] } })).line).toBe('Sent with your next message: this question (no earlier answers).');
  });

  it('tells the coach why a prep question is asked and its pitfalls, when the question has them (032)', () => {
    const base = { id: 'q1', title: 'Disagreement', text: 'Tell me about a disagreement.', followUps: [], signals: ['A result'], pitfalls: [], references: [] } as unknown as Question;
    const subject = (question: Question) => ({ kind: 'question' as const, id: 'q1', label: 'Disagreement', question, attempts: [] });

    const researched = buildContext(contextInput({ mode: 'prep', sources: ALL_OFF, subject: subject({ ...base, whyAsked: 'To see how you handle conflict.', pitfalls: ['Blames the other person', 'No outcome'] }) }));
    const plain = buildContext(contextInput({ mode: 'prep', sources: ALL_OFF, subject: subject(base) }));

    expect(researched.text).toContain('Strong answers show: A result\nWhy interviewers ask it: To see how you handle conflict.\nCommon pitfalls: Blames the other person; No outcome');
    expect(plain.text).not.toContain('Why interviewers ask it');
    expect(plain.text).not.toContain('Common pitfalls');
  });

  it('never passes the total budget, whatever the library holds (SC-004)', () => {
    const huge = 'word '.repeat(10_000);
    const session = { ...SESSION, transcript: Array.from({ length: 300 }, (_, i) => ({ speaker: 'you' as const, kind: 'answer' as const, question: 1, text: `${i} ${huge.slice(0, 400)}` })) };
    const roles = Array.from({ length: 20 }, (_, i) => roleDetail(`r${i}`, `Company ${i}`, { jobDescription: huge }));
    const sessions = Array.from({ length: 50 }, () => ({ day: '2026-12-01', type: huge.slice(0, 300), role: null, round: null, score: null, weakest: [] }));
    const inbox = Array.from({ length: 50 }, (_, i) => inboxItem(`m${i}`, { title: huge.slice(0, 900), text: huge }));
    const stories = Array.from({ length: 40 }, (_, i) => ({ title: `Story ${i}`, competencies: ['Conflict'], strength: 3, lastRehearsed: null, draft: false, parts: [{ label: 'Situation', text: huge }] }));
    const built = buildContext(contextInput({ mode: 'debrief', sources: { plan: true, roles: roles.map((r) => r.role.slug), sessions: true, inbox: true, stories: true }, subject: { kind: 'session', id: 's', label: 's', session, report: REPORT }, roles, sessions, inbox, stories }));
    const total = Object.values(BUDGETS).reduce((a, b) => a + b, 0);
    expect(total).toBe(31_000);
    expect(part(built, 'stories').left).toMatch(/stories left out$/);
    expect(built.text.length).toBeLessThanOrEqual(total + 200);
    expect(part(built, 'subject').left).toMatch(/later parts? of the transcript left out$/);
  });
});

describe('the offers source and subject (024)', () => {
  const offers = (extra: Partial<NonNullable<Parameters<typeof contextInput>[0]>['offers']> = {}) => ({ today: '2027-01-18', open: [offerView()], decided: [], priorities: ['level' as const, 'team' as const], ...extra });

  it('lists the priorities, then each open offer with its terms, estimate, levels and days left', () => {
    // Act
    const built = buildContext(contextInput({ mode: 'offers', sources: { ...ALL_OFF, offers: true }, offers: offers() }));
    // Assert
    expect(built.text).toContain('## Offers and priorities\nPriorities: Level, Team.');
    expect(built.text).toContain('- Ferrous Pay · EM II (role: EM, Payments; their role level Senior EM): app level EM, below the role level Senior EM; USD; base 230,000; bonus target 10%; equity 0.08% options · strike 4.10 (4-yr vest · 1-yr cliff); sign-on none; year 1 estimate 253,000 + options (not valued); team Payments core, 9 people; work hybrid; decide by 2027-01-24 (6 days left)');
    expect(part(built, 'offers')).toMatchObject({ on: true, label: 'Offers and priorities', detail: '1 open offer, 2 priorities' });
  });

  it('lists decided offers one line each, says when there are none, and when no priorities were given', () => {
    const decided = [{ ...offerView(), reason: 'declined' as const }];
    const built = buildContext(contextInput({ mode: 'offers', sources: { ...ALL_OFF, offers: true }, offers: offers({ open: [], decided, priorities: [] }) }));
    expect(built.text).toContain('No priorities given.\nThere are no open offers.\nDecided: Ferrous Pay · EM II (declined).');
    expect(buildContext(contextInput({ sources: { ...ALL_OFF, offers: true }, offers: offers({ open: [], priorities: [] }) })).text).toContain('There are no offers.');
  });

  it('sends no offer numbers while the source is off (SC-004)', () => {
    const built = buildContext(contextInput({ mode: 'offers', sources: { ...ALL_OFF, plan: true }, offers: offers() }));
    expect(built.text).not.toContain('230,000');
    expect(built.text).not.toContain('Ferrous');
    expect(part(built, 'offers')).toMatchObject({ on: false, detail: '' });
  });

  it('cuts the offers at their budget', () => {
    const many = Array.from({ length: 60 }, (_, i) => offerView({ slug: `o${i}`, notes: 'n'.repeat(250) }, { head: `Company ${i} · EM` }));
    const built = buildContext(contextInput({ mode: 'offers', sources: { ...ALL_OFF, offers: true }, offers: offers({ open: many }) }));
    expect(part(built, 'offers').left).toMatch(/offers left out$/);
    expect(built.text.length).toBeLessThanOrEqual(BUDGETS.offers + 40);
  });

  it('puts the subject offer and its role first, or says it was deleted', () => {
    const subject = { kind: 'offer' as const, id: 'ferrous', label: 'Ferrous Pay · EM II', offer: offerView(), role: roleDetail('ferrous', 'Ferrous Pay') };
    const built = buildContext(contextInput({ mode: 'offers', sources: ALL_OFF, subject }));
    expect(built.text.startsWith('## The offer to focus on\n- Ferrous Pay · EM II')).toBe(true);
    expect(built.text).toContain('Ferrous Pay · Senior EM · stage interviewing');
    expect(part(built, 'subject')).toMatchObject({ label: 'This offer', detail: 'its terms and role' });
    const gone = buildContext(contextInput({ mode: 'offers', sources: ALL_OFF, subject: { kind: 'offer', id: 'x', label: 'x', missing: true } }));
    expect(part(gone, 'subject').detail).toBe('This offer was deleted.');
  });
});
