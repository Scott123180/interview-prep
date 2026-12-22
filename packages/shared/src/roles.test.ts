import { describe, expect, it } from 'vitest';
import { RoleFileSchema, STAGES, TimelineEventSchema } from './roles.ts';
import { calibrationAnswerSchema, RoleInputSchema } from './rolesApi.ts';

const AT = '2026-12-18T10:00:00.000Z';

const example = {
  company: 'Northwind Robotics',
  title: 'Senior EM, Autonomy Platform',
  track: 'em',
  level_name: 'M2',
  level: {
    id: 'senior_em',
    status: 'confirmed',
    set_by: 'ai',
    confidence: 'high',
    rationale: 'Two teams through leads is Senior EM scope.',
    evidence: [{ source: 'job_description', text: 'Lead 2 teams, ~14 engineers' }],
    for_level_name: 'M2',
    at: AT,
    confirmed_at: AT,
  },
  stage: 'interviewing',
  applied: '2026-12-02',
  next: { date: '2027-01-14', label: 'Onsite' },
  rounds: [{ name: 'Recruiter screen', date: '2026-12-02', done: true }],
  contacts: [{ name: 'J. Okafor', relation: 'Recruiter', email: 'j.okafor@example.com' }],
  links: [{ label: 'Job posting', url: 'https://example.com/jobs/123' }],
  job_description: 'Lead two teams.',
  archived: false,
  created: AT,
  updated: AT,
};

const firstPath = (result: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) => result.error?.issues[0]?.path.join('.');

describe('RoleFileSchema', () => {
  it('accepts the documented example', () => {
    expect(RoleFileSchema.safeParse(example).success).toBe(true);
  });

  it('defaults the stage, the lists and archived for a minimal hand-made file', () => {
    const role = RoleFileSchema.parse({ company: 'Acme', title: 'EM', track: 'em' });
    expect(role).toMatchObject({ stage: 'researching', rounds: [], contacts: [], links: [], archived: false });
  });

  it.each([
    ['track', { track: 'manager' }, 'track'],
    ['stage', { stage: 'onsite' }, 'stage'],
    ['evidence source', { level: { ...example.level, evidence: [{ source: 'blog', text: 'x' }] } }, 'level.evidence.0.source'],
    ['link address', { links: [{ label: 'Posting', url: 'ftp://example.com' }] }, 'links.0.url'],
    ['company length', { company: 'x'.repeat(121) }, 'company'],
    ['lesson on two lines', { lesson: 'one\ntwo' }, 'lesson'],
    ['job description length', { job_description: 'x'.repeat(50_001) }, 'job_description'],
  ])('rejects a bad %s and names the field', (_name, change, path) => {
    expect(firstPath(RoleFileSchema.safeParse({ ...example, ...change }))).toBe(path);
  });

  it('lists the six stages in board order', () => {
    expect(STAGES).toEqual(['researching', 'applied', 'screening', 'interviewing', 'offer', 'closed']);
  });
});

describe('TimelineEventSchema', () => {
  it.each([
    { at: AT, kind: 'created', stage: 'researching' },
    { at: AT, kind: 'stage', from: 'applied', to: 'screening' },
    { at: AT, kind: 'note', text: 'HM call' },
    { at: AT, kind: 'level-suggested', level: 'senior_em', confidence: 'high' },
    { at: AT, kind: 'level-confirmed', level: 'senior_em', by: 'you' },
    { at: AT, kind: 'edited', fields: ['title'] },
    { at: AT, kind: 'archived' },
    { at: AT, kind: 'restored' },
    { at: AT, kind: 'applied', text: 'Contact added: Dana Ruiz', via: 'Re: Phone screen' },
    { at: AT, kind: 'undone', text: 'Undid: Moved to Screening' },
  ])('accepts a $kind event', (event) => {
    expect(TimelineEventSchema.safeParse(event).success).toBe(true);
  });

  it('keeps the inbox label on any kind and refuses one over 160 characters', () => {
    expect(TimelineEventSchema.parse({ at: AT, kind: 'stage', from: 'applied', to: 'screening', via: 'Re: Phone screen' })).toMatchObject({ via: 'Re: Phone screen' });
    expect(TimelineEventSchema.safeParse({ at: AT, kind: 'archived', via: 'x'.repeat(161) }).success).toBe(false);
  });

  it('rejects an unknown kind and a missing time', () => {
    expect(TimelineEventSchema.safeParse({ at: AT, kind: 'deleted' }).success).toBe(false);
    expect(TimelineEventSchema.safeParse({ kind: 'archived' }).success).toBe(false);
  });
});

describe('RoleInputSchema', () => {
  it('trims text and treats empty strings as absent', () => {
    const input = RoleInputSchema.parse({ company: ' Acme ', title: 'EM', track: 'em', levelName: '', applied: '', notes: '  ' });
    expect(input).toEqual({ company: 'Acme', title: 'EM', track: 'em' });
  });

  it('requires company, title and track', () => {
    const result = RoleInputSchema.safeParse({ company: '', title: 'EM' });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.path.join('.')).sort()).toEqual(['company', 'track']);
  });

  it('enforces the list and text limits', () => {
    const rounds = Array.from({ length: 21 }, (_, i) => ({ name: `Round ${i}`, done: false }));
    expect(firstPath(RoleInputSchema.safeParse({ company: 'A', title: 'B', track: 'ic', rounds }))).toBe('rounds');
    expect(firstPath(RoleInputSchema.safeParse({ company: 'A', title: 'B', track: 'ic', contacts: [{ name: 'X', email: 'not-an-email' }] }))).toBe('contacts.0.email');
  });
});

describe('calibrationAnswerSchema', () => {
  const schema = calibrationAnswerSchema(['em', 'senior_em', 'director', 'sr_director']);
  const answer = { level: 'senior_em', confidence: 'high', rationale: 'Scope fits.', evidence: [{ source: 'title', text: 'Senior EM' }] };

  it('accepts a level of the track with one to six evidence items', () => {
    expect(schema.safeParse(answer).success).toBe(true);
  });

  it('refuses a level of another track and an answer without evidence', () => {
    expect(schema.safeParse({ ...answer, level: 'staff' }).success).toBe(false);
    expect(schema.safeParse({ ...answer, evidence: [] }).success).toBe(false);
  });
});

describe('practiced events (011)', () => {
  it('reads a practiced event with and without a round', () => {
    const event = { at: AT, kind: 'practiced', session: '2026-12-20-behavioral-hiring-manager', mock: 'Behavioral', round: 'Onsite' };
    expect(TimelineEventSchema.parse(event)).toEqual(event);
    expect(TimelineEventSchema.safeParse({ ...event, round: undefined }).success).toBe(true);
    expect(TimelineEventSchema.safeParse({ ...event, session: '../x' }).success).toBe(false);
  });
});
