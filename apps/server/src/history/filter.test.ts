import type { HistoryEntry, HistoryQuery } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { foldText } from './fold.ts';
import { localDay, matchesQuery, type Row } from './filter.ts';

function row(overrides: Partial<HistoryEntry> = {}, extra: Partial<Row> = {}): Row {
  const entry: HistoryEntry = {
    id: '2026-12-09-behavioral-hiring-manager',
    startedAt: '2026-12-09T12:00:00.000Z',
    endedAt: '2026-12-09T12:30:00.000Z',
    status: 'completed',
    type: { id: 'behavioral', name: 'Behavioral' },
    level: { id: 'senior_em', name: 'Senior EM' },
    persona: { id: 'hiring-manager', name: 'Hiring manager' },
    questionCount: 2,
    durationMs: 1_800_000,
    report: { state: 'ready', signal: 'lean-hire' },
    match: null,
    role: null,
    round: null,
    loop: null,
    ...overrides,
  };
  const text = 'During a canary rollout the error rate jumped.';
  return { entry, subcategories: new Set(['ownership']), day: localDay(entry.startedAt), folded: foldText(text), ...extra };
}

const matches = (query: HistoryQuery, r = row(), terms: string[] = []) => matchesQuery(r, query, terms);

describe('matchesQuery', () => {
  it('matches everything with an empty query', () => {
    expect(matches({})).toBe(true);
  });

  it('filters by type, persona and subcategory', () => {
    expect(matches({ type: 'behavioral' })).toBe(true);
    expect(matches({ type: 'coding' })).toBe(false);
    expect(matches({ persona: 'hiring-manager' })).toBe(true);
    expect(matches({ persona: 'bar-raiser' })).toBe(false);
    expect(matches({ subcategory: 'ownership' })).toBe(true);
    expect(matches({ subcategory: 'conflict' })).toBe(false);
  });

  it('filters by grading: graded, not graded, or one signal; an unreadable report matches neither', () => {
    const ungraded = row({ report: { state: 'none', signal: null } });
    const invalid = row({ report: { state: 'invalid', signal: null } });
    expect(matches({ grading: 'graded' })).toBe(true);
    expect(matches({ grading: 'graded' }, ungraded)).toBe(false);
    expect(matches({ grading: 'not-graded' }, ungraded)).toBe(true);
    expect(matches({ grading: 'not-graded' })).toBe(false);
    expect(matches({ grading: 'lean-hire' })).toBe(true);
    expect(matches({ grading: 'hire' })).toBe(false);
    expect(matches({ grading: 'graded' }, invalid)).toBe(false);
    expect(matches({ grading: 'not-graded' }, invalid)).toBe(false);
  });

  it('filters by an inclusive range of local days', () => {
    const day = row().day;
    expect(matches({ from: day, to: day })).toBe(true);
    expect(matches({ from: '2026-12-10' })).toBe(false);
    expect(matches({ to: '2026-12-08' })).toBe(false);
    expect(matches({ from: '2026-12-10', to: '2026-12-01' })).toBe(false);
  });

  it('requires every search word', () => {
    expect(matches({}, row(), ['canary', 'rollout'])).toBe(true);
    expect(matches({}, row(), ['canary', 'pager'])).toBe(false);
  });
});

describe('localDay', () => {
  it('gives the local calendar day of an instant', () => {
    const d = new Date(2026, 11, 9, 23, 30);
    expect(localDay(d.toISOString())).toBe('2026-12-09');
  });
});

describe('role filter (011)', () => {
  it('keeps only the sessions for the chosen role', () => {
    const forRole = row({ role: { id: 'northwind', name: 'Northwind Robotics' } });
    expect(matches({ role: 'northwind' }, forRole)).toBe(true);
    expect(matches({ role: 'kestrel' }, forRole)).toBe(false);
    expect(matches({ role: 'northwind' })).toBe(false);
  });
});
