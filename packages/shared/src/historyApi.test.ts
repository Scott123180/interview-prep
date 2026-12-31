import { describe, expect, it } from 'vitest';
import { AttemptListSchema, COACH_CHATS_TYPE, CoachChatEntrySchema, HISTORY_QUERY_KEYS, HistoryEntrySchema, HistoryListSchema, HistoryQuerySchema, SessionDeletedSchema } from './historyApi.ts';

const named = (id: string) => ({ id, name: id.toUpperCase() });

const entry = {
  id: '2026-12-09-behavioral-hiring-manager',
  startedAt: '2026-12-09T16:00:00.000Z',
  endedAt: '2026-12-09T16:28:30.000Z',
  status: 'completed',
  type: named('behavioral'),
  level: named('senior_em'),
  persona: named('hiring-manager'),
  questionCount: 2,
  durationMs: 1_680_000,
  report: { state: 'ready', signal: 'lean-hire' },
  match: { text: 'During a canary rollout', marks: [{ start: 9, end: 15 }] },
  role: { id: 'northwind', name: 'Northwind Robotics' },
  round: 'Onsite',
  loop: { id: '2026-12-09-northwind-loop', round: 1, of: 3 },
};

describe('HistoryQuerySchema', () => {
  it('keeps every valid filter', () => {
    const query = { type: 'behavioral', subcategory: 'ownership', persona: 'bar-raiser', grading: 'lean-hire', from: '2026-12-01', to: '2026-12-14', q: 'canary' };
    expect(HistoryQuerySchema.parse(query)).toEqual(query);
  });

  it('accepts graded and not-graded as grading filters', () => {
    expect(HistoryQuerySchema.parse({ grading: 'graded' }).grading).toBe('graded');
    expect(HistoryQuerySchema.parse({ grading: 'not-graded' }).grading).toBe('not-graded');
  });

  it('drops a malformed grading value and malformed dates instead of failing', () => {
    expect(HistoryQuerySchema.parse({ grading: 'maybe', from: '12/01/2026', to: '2026-13' })).toEqual({});
  });

  it('trims the search and cuts it to 200 characters', () => {
    expect(HistoryQuerySchema.parse({ q: `  ${'a'.repeat(250)} ` }).q).toHaveLength(200);
    expect(HistoryQuerySchema.parse({ q: '  canary ' }).q).toBe('canary');
  });

  it('drops empty values', () => {
    expect(HistoryQuerySchema.parse({ type: '', q: '   ' })).toEqual({});
  });
});

describe('response schemas', () => {
  it('accepts a history list', () => {
    const list = { sessions: [entry], total: 4, options: { types: [named('behavioral')], subcategories: [{ ...named('ownership'), type: 'behavioral' }], personas: [named('bar-raiser')], roles: [named('northwind')] }, issues: [{ file: '/x/session.md', field: 'level', message: 'bad' }], library: true };
    expect(HistoryListSchema.parse(list)).toEqual({ ...list, sessions: [{ ...entry, planWeek: null, planItems: [], solo: null }], chats: [], chatTotal: 0, plan: null });
  });

  it('accepts an entry without an end, a report or a match', () => {
    const open = { ...entry, role: null, round: null, loop: null, endedAt: null, status: 'interrupted', durationMs: null, report: { state: 'none', signal: null }, match: null };
    expect(HistoryListSchema.parse({ sessions: [open], total: 1, options: { types: [], subcategories: [], personas: [], roles: [] }, issues: [], library: true }).sessions[0]).toEqual({ ...open, planWeek: null, planItems: [], solo: null });
  });

  it('rejects an unknown report state', () => {
    expect(HistoryListSchema.safeParse({ sessions: [{ ...entry, report: { state: 'lost', signal: null } }], total: 1, options: { types: [], subcategories: [], personas: [], roles: [] }, issues: [], library: true }).success).toBe(false);
  });

  it('accepts attempts with and without a review', () => {
    const attempt = {
      sessionId: entry.id,
      number: 1,
      title: 'Leading a production incident',
      startedAt: entry.startedAt,
      status: 'completed',
      type: entry.type,
      level: entry.level,
      persona: entry.persona,
      report: entry.report,
      entries: [{ speaker: 'you', kind: 'answer', question: 1, text: 'We rolled back.' }],
      review: { score: 4, comment: 'Good.', strengths: ['Roles'], gaps: [], highlights: [{ quote: 'We rolled back.', kind: 'strong', note: '' }] },
      recordings: [{ entry: 0, file: 'answer-1.webm' }],
      solo: null,
    };
    const list = { attempts: [attempt, { ...attempt, number: 2, review: null }] };
    expect(AttemptListSchema.parse(list)).toEqual(list);
  });

  it('accepts a delete answer', () => {
    expect(SessionDeletedSchema.parse({ deleted: entry.id })).toEqual({ deleted: entry.id });
  });
});

describe('role filter (011)', () => {
  it('reads the role from the query and keeps it in the query keys', () => {
    expect(HistoryQuerySchema.parse({ role: 'northwind' }).role).toBe('northwind');
    expect(HistoryQuerySchema.parse({ role: '' }).role).toBeUndefined();
  });
});

describe('coach chats and plan weeks (030)', () => {
  const chat = { id: '2026-12-22-check-in-next-week', title: 'Next week is Christmas', mode: 'check-in', modeName: 'Weekly check-in', startedAt: '2026-12-22T09:00:00.000Z', messageCount: 2, planChanges: ['A lighter week'], planWeek: 1, match: null };

  it('keeps a plan filter of counted or a week from 1 to 12, and drops anything else', () => {
    expect(HistoryQuerySchema.parse({ plan: 'counted' }).plan).toBe('counted');
    expect(HistoryQuerySchema.parse({ plan: '1' }).plan).toBe('1');
    expect(HistoryQuerySchema.parse({ plan: '12' }).plan).toBe('12');
    for (const bad of ['0', '13', 'week-2', 'all']) expect(HistoryQuerySchema.parse({ plan: bad })).toEqual({});
  });

  it('keeps the plan filter in the address and names the coach chats type', () => {
    expect(HISTORY_QUERY_KEYS).toContain('plan');
    expect(COACH_CHATS_TYPE).toBe('coach-chats');
  });

  it('reads a session with its plan week and the plan items it counted for', () => {
    const parsed = HistoryEntrySchema.parse({ ...entry, planWeek: 2, planItems: [{ id: 'i4', title: 'Leading a production incident' }] });
    expect(parsed).toMatchObject({ planWeek: 2, planItems: [{ id: 'i4' }] });
    expect(HistoryEntrySchema.safeParse({ ...entry, planWeek: 0 }).success).toBe(false);
  });

  it('reads a coach chat entry and refuses a negative message count', () => {
    expect(CoachChatEntrySchema.parse(chat)).toEqual(chat);
    expect(CoachChatEntrySchema.safeParse({ ...chat, messageCount: -1 }).success).toBe(false);
    expect(CoachChatEntrySchema.safeParse({ ...chat, mode: 'gossip' }).success).toBe(false);
  });

  it('reads a list with chats, their total and the plan span', () => {
    const list = { sessions: [], total: 0, chats: [chat], chatTotal: 3, plan: { start: '2026-12-21', weeks: 4 }, options: { types: [], subcategories: [], personas: [], roles: [] }, issues: [], library: true };
    expect(HistoryListSchema.parse(list)).toEqual(list);
  });
});
