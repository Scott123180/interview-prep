import { describe, expect, it } from 'vitest';
import { LoopLinkSchema } from './practiceApi.ts';
import {
  FULL_LOOP,
  LoopFileSchema,
  LoopRequestSchema,
  LoopViewSchema,
  loopDebrief,
  loopRoundLabel,
  roleLoopRounds,
  roundLength,
  standardLoopRounds,
} from './loops.ts';

const request = { level: 'senior_em', length: { kind: 'minutes', minutes: 45 }, rounds: [{ name: 'Values', type: 'behavioral', persona: 'bar-raiser' }] };

describe('LoopLinkSchema', () => {
  it('parses a round within its count and refuses one past it', () => {
    expect(LoopLinkSchema.parse({ id: '2026-12-30-em-loop', round: 2, of: 4 })).toEqual({ id: '2026-12-30-em-loop', round: 2, of: 4 });
    expect(LoopLinkSchema.safeParse({ id: '2026-12-30-em-loop', round: 5, of: 4 }).success).toBe(false);
    expect(LoopLinkSchema.safeParse({ id: 'Bad Id', round: 1, of: 1 }).success).toBe(false);
  });
});

describe('LoopRequestSchema', () => {
  it('parses a request with optional role, answer mode and voice', () => {
    const full = { ...request, role: { slug: 'northwind' }, answerBy: 'typing', interviewerVoice: false };
    expect(LoopRequestSchema.parse(full)).toEqual(full);
  });

  it('refuses no rounds, more than eight, and a full-loop round', () => {
    expect(LoopRequestSchema.safeParse({ ...request, rounds: [] }).success).toBe(false);
    expect(LoopRequestSchema.safeParse({ ...request, rounds: Array.from({ length: 9 }, () => request.rounds[0]) }).success).toBe(false);
    expect(LoopRequestSchema.safeParse({ ...request, rounds: [{ ...request.rounds[0], type: FULL_LOOP }] }).success).toBe(false);
  });
});

describe('LoopFileSchema', () => {
  const file = {
    id: '2026-12-30-northwind-loop',
    created: '2026-12-30T09:00:00.000Z',
    role: 'northwind',
    level: 'senior_em',
    length: { minutes: 45 },
    answer_by: 'typing',
    interviewer_voice: false,
    rounds: [{ name: 'Values', type: 'behavioral', persona: 'bar-raiser', session: '2026-12-30-behavioral-bar-raiser' }, { name: 'System design', type: 'system-design', persona: 'staff-engineer' }],
  };

  it('parses the documented file', () => {
    expect(LoopFileSchema.parse(file)).toEqual(file);
  });

  it('refuses a bad length and a round without a type, naming the field', () => {
    const bad = LoopFileSchema.safeParse({ ...file, length: { minutes: 7 }, rounds: [{ name: 'Values', persona: 'bar-raiser' }] });
    expect(bad.success).toBe(false);
    expect(bad.error!.issues.map((i) => i.path.join('.'))).toEqual(expect.arrayContaining(['length', 'rounds.0.type']));
  });
});

describe('LoopViewSchema', () => {
  it('parses a view with a debrief', () => {
    const view = {
      id: 'x-loop', file: '/lib/loops/x-loop.yaml', title: 'Senior EM loop', role: null, level: { id: 'senior_em', name: 'Senior EM' }, createdAt: '2026-12-30T09:00:00.000Z',
      rounds: [{ number: 1, name: 'Values', type: { id: 'behavioral', name: 'Behavioral' }, persona: { id: 'bar-raiser', name: 'Bar raiser' }, minutes: 45, session: 's1', status: 'completed', report: { signal: 'hire', score: 3.8 }, gradable: false }],
      next: null, running: null, finished: true, debrief: { signal: 'hire', strongest: 1, weakest: 1 },
    };
    expect(LoopViewSchema.parse(view)).toEqual(view);
  });
});

describe('roundLength', () => {
  it('turns a question count into the base minutes for design and coding only', () => {
    expect(roundLength('system-design', { kind: 'questions', count: 3 })).toEqual({ kind: 'minutes', minutes: 45 });
    expect(roundLength('coding', { kind: 'questions', count: 1 })).toEqual({ kind: 'minutes', minutes: 45 });
    expect(roundLength('behavioral', { kind: 'questions', count: 3 })).toEqual({ kind: 'questions', count: 3 });
    expect(roundLength('coding', { kind: 'minutes', minutes: 60 })).toEqual({ kind: 'minutes', minutes: 60 });
  });
});

describe('loopDebrief', () => {
  const round = (number: number, signal: string, score: number | null) => ({ number, report: { signal, score } }) as Parameters<typeof loopDebrief>[0][number];

  it('is the lower median of the round signals', () => {
    expect(loopDebrief([round(1, 'hire', 3.8), round(2, 'lean-hire', 3.2), round(3, 'strong-hire', 4.6)])?.signal).toBe('hire');
    expect(loopDebrief([round(1, 'hire', 3.8), round(2, 'lean-no', 2.6)])?.signal).toBe('lean-no');
  });

  it('caps the signal at lean no when any round is a strong no', () => {
    expect(loopDebrief([round(1, 'strong-hire', 4.8), round(2, 'strong-hire', 4.7), round(3, 'strong-no', 1.2)])?.signal).toBe('lean-no');
  });

  it('names the strongest and weakest rounds by score, ties to the earlier round, skipping unscored rounds', () => {
    const debrief = loopDebrief([round(1, 'hire', 3.5), round(2, 'hire', null), round(3, 'hire', 4.1), round(4, 'lean-hire', 3.5), round(5, 'hire', 4.1)]);
    expect(debrief).toMatchObject({ strongest: 3, weakest: 1 });
    expect(loopDebrief([round(1, 'hire', null)])).toMatchObject({ strongest: null, weakest: null });
  });

  it('is null until every round has a report', () => {
    expect(loopDebrief([round(1, 'hire', 3.8), { number: 2, report: null }])).toBeNull();
    expect(loopDebrief([])).toBeNull();
  });
});

describe('loopRoundLabel', () => {
  it('reads Loop round N of M', () => {
    expect(loopRoundLabel({ id: 'x', round: 2, of: 4 })).toBe('Loop round 2 of 4');
  });
});

const categories = [
  { id: 'behavioral', name: 'Behavioral', rounds: ['values'] },
  { id: 'people-management', name: 'People management', rounds: ['people management'] },
  { id: 'system-design', name: 'System design', rounds: ['design'] },
  { id: 'open-ended', name: 'Open-ended', rounds: ['recruiter'] },
];
const persona = (id: string, name: string, extra: { rounds?: string[]; role?: string; kind?: 'interviewer' | 'coach' } = {}) => ({ id, name, kind: extra.kind ?? 'interviewer', rounds: extra.rounds, role: extra.role });
const personas = [
  persona('hiring-manager', 'Hiring manager'),
  persona('bar-raiser', 'Bar raiser'),
  persona('staff-engineer', 'Staff engineer'),
  persona('friendly-recruiter', 'Friendly recruiter', { rounds: ['recruiter'] }),
  persona('kestrel-cto', 'Kestrel CTO', { role: 'kestrel' }),
  persona('coach', 'Coach', { kind: 'coach' }),
];
const ctx = { categories, personas, later: {} };

describe('roleLoopRounds', () => {
  const rounds = [
    { name: 'Lunch', date: null, done: false },
    { name: 'System design', date: '2027-01-14', done: false },
    { name: 'Values', date: '2027-01-10', done: false },
    { name: 'Recruiter screen', date: '2026-12-01', done: false },
    { name: 'Hiring manager chat', date: '2027-01-12', done: true },
  ];

  it('lists the upcoming rounds in order with the type and interviewer their names give', () => {
    const plan = roleLoopRounds(rounds, '2026-12-30', { ...ctx, roleSlug: 'northwind' });
    expect(plan.extra).toBe(0);
    expect(plan.rounds).toEqual([
      { name: 'Values', type: 'behavioral', persona: 'hiring-manager' },
      { name: 'System design', type: 'system-design', persona: 'hiring-manager' },
      { name: 'Lunch', type: null, persona: 'hiring-manager' },
    ]);
  });

  it("prefers a persona the name gives, then the role's research persona, and never another role's", () => {
    const plan = roleLoopRounds([{ name: 'Recruiter call', date: null, done: false }, { name: 'Values', date: null, done: false }], '2026-12-30', { ...ctx, roleSlug: 'kestrel' });
    expect(plan.rounds.map((r) => r.persona)).toEqual(['friendly-recruiter', 'kestrel-cto']);
    const other = roleLoopRounds([{ name: 'Values', date: null, done: false }], '2026-12-30', { ...ctx, roleSlug: 'northwind' });
    expect(other.rounds[0]!.persona).toBe('hiring-manager');
  });

  it('splits a round that lists several interviews into one loop round each, keeping the role round it came from (D-387)', () => {
    const onsite = 'Onsite: values, people management, system design, VP chat';
    const plan = roleLoopRounds([{ name: onsite, date: null, done: false }, { name: 'Recruiter screen', date: null, done: false }], '2026-12-30', { ...ctx, roleSlug: 'northwind' });
    expect(plan.rounds).toEqual([
      { name: 'Onsite: values', type: 'behavioral', persona: 'hiring-manager', roleRound: onsite },
      { name: 'Onsite: people management', type: 'people-management', persona: 'hiring-manager', roleRound: onsite },
      { name: 'Onsite: system design', type: 'system-design', persona: 'hiring-manager', roleRound: onsite },
      { name: 'Onsite: VP chat', type: null, persona: 'hiring-manager', roleRound: onsite },
      { name: 'Recruiter screen', type: 'open-ended', persona: 'friendly-recruiter' },
    ]);
  });

  it('keeps a round with one named interview, or several parts naming one type, whole', () => {
    const plan = roleLoopRounds([{ name: 'Values, culture and lunch', date: null, done: false }], '2026-12-30', { ...ctx, roleSlug: 'northwind' });
    expect(plan.rounds).toEqual([{ name: 'Values, culture and lunch', type: 'behavioral', persona: 'hiring-manager' }]);
  });

  it('skips types that are not available yet', () => {
    const plan = roleLoopRounds([{ name: 'System design', date: null, done: false }], '2026-12-30', { ...ctx, later: { 'system-design': 'M9' }, roleSlug: 'northwind' });
    expect(plan.rounds[0]!.type).toBeNull();
  });

  it('keeps the first eight rounds and counts the rest', () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ name: `Values ${i + 1}`, date: null, done: false }));
    const plan = roleLoopRounds(many, '2026-12-30', { ...ctx, roleSlug: 'northwind' });
    expect(plan.rounds).toHaveLength(8);
    expect(plan.extra).toBe(2);
  });
});

describe('standardLoopRounds', () => {
  it('maps the standard loop, leaving out unknown types and using the default for unknown personas', () => {
    const loop = [
      { name: 'Recruiter screen', type: 'open-ended', persona: 'friendly-recruiter' },
      { name: 'Puzzle', type: 'brain-teasers', persona: 'staff-engineer' },
      { name: 'Behavioral', type: 'behavioral', persona: 'ghost' },
      { name: 'Design', type: 'system-design' },
    ];
    expect(standardLoopRounds(loop, ctx)).toEqual([
      { name: 'Recruiter screen', type: 'open-ended', persona: 'friendly-recruiter' },
      { name: 'Puzzle', type: null, persona: 'staff-engineer' },
      { name: 'Behavioral', type: 'behavioral', persona: 'hiring-manager' },
      { name: 'Design', type: 'system-design', persona: 'hiring-manager' },
    ]);
  });

  it('is empty without a standard loop', () => {
    expect(standardLoopRounds(undefined, ctx)).toEqual([]);
  });
});
