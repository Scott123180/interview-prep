import type { TrendsView } from '@interview-prep/shared';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { TrendsPanel } from './TrendsPanel.tsx';

const READINESS = { layer: 'foundation', layerName: 'Foundation', round: null, category: 'system-design', categoryName: 'System design', target: 3.5, mean: 2.8, sessions: 2, label: 'needs-work' as const, previous: null, trend: null };

function view(extra: Partial<TrendsView> = {}): TrendsView {
  return {
    library: true, today: '2026-12-30', from: '2026-11-30',
    types: [
      { type: 'behavioral', name: 'Behavioral', mean: 3.4, sessions: 3, readiness: null },
      { type: 'system-design', name: 'System design', mean: 2.8, sessions: 2, readiness: READINESS },
    ],
    weakest: [
      { id: 'specifics', name: 'Specifics and metrics', mean: 2.4, previous: 1.9, change: 'up' },
      { id: 'capacity', name: 'Capacity estimates', mean: 2.9, previous: 3, change: 'steady' },
      { id: 'talking', name: 'Talking while coding', mean: 3, previous: null, change: null },
    ],
    delivery: { answers: 6, averageSeconds: 220, fillersPerMinute: 4.1, previousFillersPerMinute: 6.8, fillersChange: 'down', wpm: 152, previousWpm: 150, paceChange: 'steady' },
    start: null,
    solo: null,
    ...extra,
  };
}

function open(answer: { status?: number; body: unknown }) {
  stubFetch((call) => (call.url === '/api/trends' ? answer : undefined));
  return renderRoute('/history', '/history', <TrendsPanel />);
}

describe('TrendsPanel: average score by type', () => {
  it('shows each type’s average, its session count and a decorative bar', async () => {
    open({ body: view() });
    const card = await screen.findByRole('region', { name: 'Average score by type, last 30 days' });
    const rows = within(card).getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('Behavioral');
    expect(rows[0]).toHaveTextContent('3.4');
    expect(rows[0]).toHaveTextContent('from 3 sessions');
    const bar = rows[0]!.querySelector('.trend-bar');
    expect(bar).toHaveAttribute('aria-hidden', 'true');
    expect(bar?.querySelector('i')).toHaveStyle({ width: '68%' });
  });

  it('shows the foundation readiness label beside a type that has one', async () => {
    open({ body: view() });
    const card = await screen.findByRole('region', { name: 'Average score by type, last 30 days' });
    const rows = within(card).getAllByRole('listitem');
    expect(within(rows[1]!).getByRole('button', { name: 'Needs work' })).toHaveAttribute('title', '2.8 of 5 (target 3.5) from 2 graded sessions');
    expect(within(rows[0]!).queryByRole('button')).toBeNull();
  });

  it('points to Practice when nothing was graded in the last 30 days', async () => {
    open({ body: view({ types: [], weakest: [] }) });
    expect(await screen.findByText('No graded sessions in the last 30 days.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start a mock interview' })).toHaveAttribute('href', '/practice');
    expect(screen.getByText('Nothing to rank yet: grade a session to see your weakest rubric items.')).toBeInTheDocument();
  });
});

describe('TrendsPanel: weakest rubric items', () => {
  it('lists the items lowest first with their change', async () => {
    open({ body: view() });
    const card = await screen.findByRole('region', { name: 'Weakest rubric items' });
    const rows = within(card).getAllByRole('listitem');
    expect(rows.map((r) => r.textContent)).toEqual(['Specifics and metrics2.4↑ from 1.9', 'Capacity estimates2.9flat', 'Talking while coding3']);
  });
});

describe('TrendsPanel: delivery', () => {
  it('shows fillers per minute, the average answer length and the pace', async () => {
    open({ body: view() });
    const delivery = await screen.findByRole('region', { name: 'Delivery' });
    expect(within(delivery).getByRole('group', { name: 'Fillers per minute' })).toHaveTextContent('4.1down from 6.8');
    expect(within(delivery).getByRole('group', { name: 'Average answer length' })).toHaveTextContent('3:40target 2–3 min');
    expect(within(delivery).getByRole('group', { name: 'Speaking pace' })).toHaveTextContent('152 wpmsteady');
  });

  it('shows a dash for a rate it cannot compute', async () => {
    open({ body: view({ delivery: { answers: 1, averageSeconds: 0, fillersPerMinute: null, previousFillersPerMinute: null, fillersChange: null, wpm: null, previousWpm: null, paceChange: null } }) });
    const delivery = await screen.findByRole('region', { name: 'Delivery' });
    expect(within(delivery).getByRole('group', { name: 'Fillers per minute' })).toHaveTextContent('—');
    expect(within(delivery).getByRole('group', { name: 'Speaking pace' })).toHaveTextContent('—');
  });

  it('explains that answering out loud fills the tiles', async () => {
    open({ body: view({ delivery: null }) });
    expect(await screen.findByText('Answer out loud in Practice to see your fillers, answer length and pace here.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open Practice' })).toHaveAttribute('href', '/practice');
  });
});

describe('TrendsPanel: time to start (026)', () => {
  it('shows the average time to start with its change', async () => {
    open({ body: view({ start: { answers: 5, averageSeconds: 4.2, previousAverageSeconds: 8.5, change: 'down' } }) });
    const delivery = await screen.findByRole('region', { name: 'Delivery' });
    expect(within(delivery).getByRole('group', { name: 'Time to start' })).toHaveTextContent('4.2 sdown from 8.5 s');
  });

  it('shows the tile beside the voice hint when no answer was spoken', async () => {
    open({ body: view({ delivery: null, start: { answers: 2, averageSeconds: 3, previousAverageSeconds: null, change: null } }) });
    const delivery = await screen.findByRole('region', { name: 'Delivery' });
    expect(within(delivery).getByRole('group', { name: 'Time to start' })).toHaveTextContent('3 s');
    expect(within(delivery).getByText('Answer out loud in Practice to see your fillers, answer length and pace here.')).toBeInTheDocument();
  });

  it('has no tile without timed answers', async () => {
    open({ body: view() });
    await screen.findByRole('region', { name: 'Delivery' });
    expect(screen.queryByRole('group', { name: 'Time to start' })).toBeNull();
  });
});

describe('TrendsPanel: states', () => {
  it('points to Settings without a library folder', async () => {
    open({ body: view({ library: false, types: [], weakest: [], delivery: null }) });
    expect(await screen.findByText('Choose a library folder in Settings to keep your sessions.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open Settings' })).toHaveAttribute('href', '/settings');
  });

  it('says it is loading, then shows a failure as an alert', async () => {
    open({ status: 500, body: { error: { code: 'internal_error', message: 'Something went wrong.' } } });
    expect(screen.getByText('Loading your trends…')).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.');
  });
  it('shows the solo coding card once there are solo attempts (036)', async () => {
    open({ body: view({ solo: { attempts: 3, solved: 2, byPattern: [{ id: 'graphs', name: 'Graphs', solved: 2 }], firstSubmitRate: 0.5, medianSolveMs: 845_000, hintsPerSolve: 1 } }) });
    const card = await screen.findByRole('region', { name: 'Solo coding' });
    expect(card).toHaveTextContent('2 of 3 attempts solved');
    expect(card).toHaveTextContent('50%');
    expect(card).toHaveTextContent('14:05');
    expect(within(card).getByRole('list', { name: 'Solved by pattern' })).toHaveTextContent('Graphs: 2 solved');
  });
});
