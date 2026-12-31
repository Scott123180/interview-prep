import type { CollectionSummary, ContentIssues, Question, QuestionSummary, Scale, StoryFitList, TaxonomyWithCounts } from '@interview-prep/shared';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { vi } from 'vitest';

/** Test-only fixtures and a fake API for the question bank screens. */

export const taxonomy: TaxonomyWithCounts = {
  total: 3,
  categories: [
    { id: 'behavioral', name: 'Behavioral', questionCount: 2, subcategories: [{ id: 'conflict', name: 'Conflict', questionCount: 2 }, { id: 'failure', name: 'Failure', questionCount: 0 }] },
    { id: 'people-management', name: 'People management', questionCount: 1, subcategories: [{ id: 'performance', name: 'Performance', questionCount: 1 }] },
  ],
};

export const scale: Scale = {
  tracks: {
    em: { name: 'Engineering manager', levels: [{ id: 'em', name: 'EM', summary: 'One team.' }, { id: 'senior_em', name: 'Senior EM', summary: 'Several teams.' }] },
    ic: { name: 'Individual contributor', levels: [{ id: 'senior', name: 'Senior', summary: 'Features.' }] },
  },
};

export function question(overrides: Partial<Question> = {}): Question {
  return {
    id: 'peer',
    title: 'Peer conflict',
    text: 'Tell me about a conflict with a peer.',
    category: 'behavioral',
    subcategory: 'conflict',
    tracks: ['em', 'ic'],
    levels: [],
    tags: [],
    followUps: [],
    signals: [],
    pitfalls: [],
    references: [],
    source: 'built-in',
    origin: 'built-in',
    path: 'questions/behavioral/conflict/peer.md',
    file: '/repo/content/questions/behavioral/conflict/peer.md',
    ...overrides,
  };
}

export const questions: Question[] = [
  question(),
  question({ id: 'manager', title: 'Disagreeing with your manager', text: 'Describe a disagreement with your manager.', source: 'mine', origin: 'library', path: 'questions/behavioral/conflict/manager.md' }),
  question({ id: 'under', title: 'Managing an underperformer', text: 'An engineer is underperforming.', category: 'people-management', subcategory: 'performance', tags: ['feedback'], origin: 'library', path: 'questions/people/under.md' }),
];

export const collections: CollectionSummary[] = [
  { id: 'loop', name: 'Northwind loop', kind: 'hand', questionCount: 1, editable: true, deletable: true, origin: 'library', path: 'collections/loop.yaml' },
  { id: 'imported', name: 'Imported list', kind: 'import', questionCount: 1, editable: false, deletable: false, origin: 'library', path: 'collections/imported.yaml' },
  { id: 'smart:never-practiced', name: 'Never practiced', kind: 'smart', questionCount: 3, editable: false, deletable: false },
];

const MEMBERS: Record<string, string[]> = { loop: ['under'], imported: ['peer'], 'smart:never-practiced': ['peer', 'manager', 'under'] };

const summary = ({ text: _t, followUps: _f, signals: _s, rubric: _r, starterCode: _c, tests: _x, coding: _p, ...rest }: Question): QuestionSummary => rest;

/** A stand-in for GET /api/questions: the fixture questions filtered like the server would. */
function listQuestions(params: URLSearchParams, all: Question[]) {
  const q = params.get('q')?.toLowerCase().split(/\s+/).filter(Boolean) ?? [];
  const collection = params.get('collection');
  const matches = all.filter(
    (x) =>
      (!params.get('category') || x.category === params.get('category')) &&
      (!params.get('subcategory') || x.subcategory === params.get('subcategory')) &&
      (!collection || (MEMBERS[collection] ?? []).includes(x.id)) &&
      q.every((w) => `${x.title} ${x.text} ${x.tags.join(' ')}`.toLowerCase().includes(w)),
  );
  return { questions: matches.map(summary), total: matches.length };
}

export interface Call {
  method: string;
  url: string;
  body?: unknown;
}

type Reply = { status?: number; body: unknown };
export type Handler = (call: Call) => Reply | undefined;

const json = ({ status = 200, body }: Reply) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** Answers the read routes from the fixtures; `handler` answers (or overrides) anything else. */
export function stubApi(handler: Handler = () => undefined, data: { questions?: Question[]; collections?: CollectionSummary[]; issues?: ContentIssues; fits?: StoryFitList['stories'] } = {}) {
  const all = data.questions ?? questions;
  const calls: Call[] = [];
  const reads: Record<string, (url: URL) => unknown> = {
    '/api/taxonomy': () => taxonomy,
    '/api/scale': () => scale,
    '/api/collections': () => ({ collections: data.collections ?? collections }),
    '/api/content/issues': () => data.issues ?? { issues: [], loadedAt: '2026-12-21T00:00:00Z' },
    '/api/questions': (url) => listQuestions(url.searchParams, all),
    '/api/stories/fit': () => ({ stories: data.fits ?? [] }),
  };
  const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
    const call: Call = { method: init?.method ?? 'GET', url: input, body: init?.body ? JSON.parse(String(init.body)) : undefined };
    calls.push(call);
    const custom = handler(call);
    if (custom) return json(custom);
    const url = new URL(input, 'http://app');
    const read = call.method === 'GET' ? reads[url.pathname] : undefined;
    if (read) return json({ body: read(url) });
    if (call.method === 'GET' && url.pathname.endsWith('/attempts')) return json({ body: { attempts: [] } });
    const id = decodeURIComponent(url.pathname.replace('/api/questions/', ''));
    const found = call.method === 'GET' && all.find((x) => x.id === id);
    if (found) return json({ body: found });
    if (call.method === 'GET' && url.pathname.startsWith('/api/questions/')) return json({ status: 404, body: { error: { code: 'not_found', message: `No question with id "${id}".` } } });
    return json({ status: 404, body: { error: { code: 'not_found', message: `No route for ${call.method} ${input}.` } } });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, fetchMock };
}

/** Shows the current address, so tests can check navigation. */
function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

/** Render `element` at `path` (matched by `route`), with a location probe and a user-event session. */
export function renderAt(path: string | { pathname: string; state: unknown }, route: string, element: ReactNode, extraRoutes: ReactNode = null) {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={route} element={element} />
        {extraRoutes}
        <Route path="*" element={<p>Elsewhere</p>} />
      </Routes>
      <LocationProbe />
    </MemoryRouter>,
  );
  return { user };
}
