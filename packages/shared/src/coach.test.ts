import { describe, expect, it } from 'vitest';
import {
  COACH_LIMITS,
  COACH_MODE_LABELS,
  CoachHomeSchema,
  CONTEXT_PARTS,
  CoachEventSchema,
  CoachFrontMatterSchema,
  CoachProposalBlockSchema,
  CoachSendSchema,
  CoachStartSchema,
  defaultSources,
  sourcesOn,
} from './coach.ts';

const paths = (schema: { safeParse: (v: unknown) => { error?: { issues: { path: PropertyKey[] }[] } } }, value: unknown) =>
  schema.safeParse(value).error?.issues.map((i) => i.path.join('.'));

const front = {
  mode: 'debrief',
  title: 'What should I work on?',
  created: '2026-12-22T10:00:00.000Z',
  updated: '2026-12-22T10:01:00.000Z',
  sources: { plan: true, roles: ['northwind'], sessions: true, inbox: false, stories: false },
  ai: { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' },
  session: '2026-12-09-behavioral-hiring-manager',
};

describe('defaultSources (D-220)', () => {
  it('turns on plan, all active roles, sessions and the story bank for Ask and Check-in, inbox off', () => {
    expect(defaultSources('ask', { activeRoles: ['a', 'b'] })).toEqual({ plan: true, roles: ['a', 'b'], sessions: true, inbox: false, stories: true });
    expect(defaultSources('check-in', { activeRoles: [] })).toEqual({ plan: true, roles: [], sessions: true, inbox: false, stories: true });
  });

  it("turns on only the session's role for a debrief, and nothing for prep", () => {
    expect(defaultSources('debrief', { activeRoles: ['a', 'b'], sessionRole: 'b' })).toEqual({ plan: true, roles: ['b'], sessions: true, inbox: false, stories: false });
    expect(defaultSources('debrief', { activeRoles: ['a'] })).toEqual({ plan: true, roles: null, sessions: true, inbox: false, stories: false });
    expect(defaultSources('prep', { activeRoles: ['a'] })).toEqual({ plan: false, roles: null, sessions: false, inbox: false, stories: false });
  });

  it('says whether any source is on', () => {
    expect(sourcesOn({ plan: false, roles: [], sessions: false, inbox: false, stories: false })).toBe(false);
    expect(sourcesOn({ plan: false, roles: ['a'], sessions: false, inbox: false, stories: false })).toBe(true);
    expect(sourcesOn({ plan: false, roles: null, sessions: false, inbox: false, stories: true })).toBe(true);
  });
});

describe('CoachProposalBlockSchema', () => {
  it('reads the four kinds of change', () => {
    const block = CoachProposalBlockSchema.parse({
      summary: 'Lighter week',
      changes: [
        { op: 'hours', week: 2, hours: 3 },
        { op: 'drop', item: 'i7', reason: 'lowest impact' },
        { op: 'move', item: 'i9', week: 3, day: 'tue' },
        { op: 'add', week: 3, title: 'Design mock', kind: 'mock', minutes: 45, layer: 'foundation', category: 'system-design' },
      ],
    });
    expect(block.changes.map((c) => c.op)).toEqual(['hours', 'drop', 'move', 'add']);
  });

  it('names the field of a bad change, a long summary or too many changes', () => {
    expect(paths(CoachProposalBlockSchema, { summary: 'x', changes: [{ op: 'hours', week: 2, hours: 2.25 }] })).toEqual(['changes.0.hours']);
    expect(paths(CoachProposalBlockSchema, { summary: 'x', changes: [{ op: 'drop', item: 'seven' }] })).toEqual(['changes.0.item']);
    expect(paths(CoachProposalBlockSchema, { summary: 'x'.repeat(201), changes: [{ op: 'drop', item: 'i1' }] })).toEqual(['summary']);
    expect(paths(CoachProposalBlockSchema, { summary: 'x', changes: [] })).toEqual(['changes']);
    expect(paths(CoachProposalBlockSchema, { summary: 'x', changes: Array.from({ length: 13 }, () => ({ op: 'drop', item: 'i1' })) })).toEqual(['changes']);
    expect(paths(CoachProposalBlockSchema, { summary: 'x', changes: [{ op: 'add', week: 1, title: 'T', kind: 'mock', minutes: 300, layer: 'foundation' }] })).toEqual(['changes.0.minutes']);
  });
});

describe('CoachFrontMatterSchema', () => {
  it('reads a conversation and defaults its proposals', () => {
    expect(CoachFrontMatterSchema.parse(front)).toMatchObject({ mode: 'debrief', proposals: [] });
  });

  it('reads proposals and names a bad state or change id', () => {
    const proposal = { id: 'c1', message: 1, summary: 'Add a drill', state: 'applied', change: 'p7', changes: [{ op: 'drop', item: 'i1' }] };
    expect(CoachFrontMatterSchema.parse({ ...front, proposals: [proposal] }).proposals[0]).toMatchObject({ state: 'applied', change: 'p7' });
    expect(paths(CoachFrontMatterSchema, { ...front, proposals: [{ ...proposal, state: 'done' }] })).toEqual(['proposals.0.state']);
    expect(paths(CoachFrontMatterSchema, { ...front, proposals: [{ ...proposal, change: 'x' }] })).toEqual(['proposals.0.change']);
  });

  it('names a bad mode or sources', () => {
    expect(paths(CoachFrontMatterSchema, { ...front, mode: 'negotiate' })).toEqual(['mode']);
    expect(paths(CoachFrontMatterSchema, { ...front, sources: { plan: 'yes', roles: null, sessions: true, inbox: false, stories: false } })).toEqual(['sources.plan']);
  });
});

describe('requests', () => {
  const sources = { plan: true, roles: null, sessions: false, inbox: false, stories: false };

  it('keeps a message between 1 and 4,000 characters (Message.text)', () => {
    expect(CoachSendSchema.safeParse({ message: '  ', sources }).success).toBe(false);
    expect(CoachSendSchema.safeParse({ message: 'x'.repeat(COACH_LIMITS.message + 1), sources }).success).toBe(false);
    expect(CoachSendSchema.parse({ message: ' Hi ', sources }).message).toBe('Hi');
  });

  it('reads a start request with its subject', () => {
    expect(CoachStartSchema.parse({ mode: 'prep', subject: { kind: 'question', id: 'q1' }, sources, message: 'Help' }).subject).toEqual({ kind: 'question', id: 'q1' });
  });
});

describe('CoachEventSchema', () => {
  it('reads a text event', () => {
    expect(CoachEventSchema.parse({ type: 'text', text: 'Hi' })).toEqual({ type: 'text', text: 'Hi' });
  });
});

describe('the Offers and negotiation mode (024)', () => {
  it('is a mode with its label, and turns on only the offers source by default', () => {
    expect(COACH_MODE_LABELS.offers).toBe('Offers and negotiation');
    expect(defaultSources('offers', { activeRoles: ['a'] })).toEqual({ plan: false, roles: null, sessions: false, inbox: false, stories: false, offers: true });
  });

  it('leaves the offers source off in every other mode and in older files', () => {
    for (const mode of ['ask', 'check-in', 'debrief', 'prep'] as const) expect(defaultSources(mode, { activeRoles: [] }).offers ?? false).toBe(false);
    expect(CoachFrontMatterSchema.parse(front).sources.offers ?? false).toBe(false);
    expect(sourcesOn({ plan: false, roles: null, sessions: false, inbox: false, stories: false, offers: true })).toBe(true);
  });

  it('reads an offer subject and the offer in the front matter', () => {
    expect(CoachStartSchema.parse({ mode: 'offers', subject: { kind: 'offer', id: 'ferrous' }, sources: defaultSources('offers', { activeRoles: [] }), message: 'Hi' }).subject).toEqual({ kind: 'offer', id: 'ferrous' });
    expect(CoachFrontMatterSchema.parse({ ...front, mode: 'offers', session: undefined, offer: 'ferrous' }).offer).toBe('ferrous');
  });

  it('lists the offers part of the context and open offers on the coach home', () => {
    expect(CONTEXT_PARTS).toContain('offers');
    expect(CoachHomeSchema.parse({ library: true, coach: front.ai, hasPlan: false, conversations: [], roles: [], sessions: [] }).offers).toEqual([]);
  });
});
