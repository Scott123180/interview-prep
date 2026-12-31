import type { DesignView, SessionView } from '@interview-prep/shared';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CanvasProps } from '../design/canvasProps.ts';
import { sessionView } from './fixtures.ts';
import { LiveSessionScreen } from './LiveSessionScreen.tsx';
import { type Call, type Reply, renderAt, stubApi } from './testing.tsx';

// Excalidraw stays out of component tests: a stand-in canvas draws one labeled box on click.
vi.mock('../design/LazyCanvas.tsx', () => ({
  LazyCanvas: ({ label, initialElements, viewMode, onChange }: CanvasProps & { label: string }) => (
    <div role="group" aria-label={label} data-elements={initialElements.length} data-view={String(Boolean(viewMode))}>
      <button type="button" onClick={() => onChange?.([{ id: 'b', type: 'rectangle' }, { id: 'gone', type: 'rectangle', isDeleted: true }])}>Draw a box</button>
    </div>
  ),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const MIN = 60_000;
const design: DesignView = {
  phase: 'requirements',
  phases: [
    { id: 'requirements', name: 'Requirements', budgetMs: 5 * MIN, usedMs: 2 * MIN, state: 'current' },
    { id: 'estimates', name: 'Estimates', budgetMs: 5 * MIN, usedMs: 0, state: 'upcoming' },
    { id: 'wrap-up', name: 'Wrap-up', budgetMs: 5 * MIN, usedMs: 0, state: 'upcoming' },
  ],
  suggested: null,
  diagram: 'The diagram is empty.',
  notes: '- 100M/day',
};
const q1 = { speaker: 'interviewer', kind: 'question', question: 1, text: 'Design a URL shortener. Start with requirements.' } as const;
const asking = sessionView({
  setup: { ...sessionView().setup, type: 'system-design', length: { kind: 'minutes', minutes: 45 } },
  labels: { type: 'System design', level: 'Staff', persona: 'Staff engineer' },
  phase: 'answer', questionNumber: 1, questionCount: 1, remainingMs: 40 * MIN,
  transcript: [q1], questions: [{ id: 'design-url-shortener', title: 'Design a URL shortener' }], design,
});
const withPhase = (phase: 'estimates' | 'wrap-up'): SessionView => ({
  ...asking,
  design: { ...design, phase, phases: design.phases.map((p) => ({ ...p, state: p.id === phase ? 'current' : p.id === 'requirements' ? 'done' : 'upcoming' })) },
});

function api(routes: { get?: SessionView; turn?: (call: Call) => Reply; other?: (call: Call) => Reply | undefined } = {}) {
  return stubApi((call) => {
    if (call.method === 'GET' && call.url === '/api/sessions/s-1') return { body: routes.get ?? asking };
    if (call.method === 'GET' && call.url.endsWith('/diagram')) return { body: { scene: { elements: [{ id: 'old', type: 'rectangle' }] }, issue: null } };
    if (call.method === 'PUT' && call.url.endsWith('/design')) return { body: { savedAt: '2026-12-22T09:00:00.000Z', diagram: 'Components: Unlabeled box 1' } };
    if (call.url.endsWith('/turns') && routes.turn) return routes.turn(call);
    return routes.other?.(call);
  });
}

const open = (user = userEvent.setup()) => renderAt('/live/s-1', '/live/:id', <LiveSessionScreen />, user);

describe('Live system design round (020)', () => {
  it('shows the phase in the header, the question, phases, the saved diagram, notes and the interviewer', async () => {
    api();
    open();
    expect(await screen.findByRole('heading', { level: 1, name: 'System design · Staff engineer' })).toBeInTheDocument();
    expect(screen.getByText('Phase: Requirements')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Design question' })).getByText('Design a URL shortener')).toBeInTheDocument();
    const phases = screen.getByRole('region', { name: 'Phases' });
    expect(within(phases).getByRole('button', { name: 'Requirements, current, 2:00 of 5:00' })).toHaveAttribute('aria-current', 'step');
    expect(within(phases).getByText('Click a phase to make it current.')).toBeInTheDocument();
    expect(await screen.findByRole('group', { name: 'Drawing canvas' })).toHaveAttribute('data-elements', '1');
    expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveValue('- 100M/day');
    expect(within(screen.getByRole('region', { name: 'Interviewer' })).getByText(q1.text)).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Scratchpad' })).toBeNull();
  });

  it('shows the full transcript on demand', async () => {
    api();
    const { user } = open();
    const toggle = await screen.findByRole('button', { name: 'Show transcript' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(screen.getByRole('log', { name: 'Conversation' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hide transcript' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('saves the drawing without deleted elements and the notes, and shows what the interviewer sees', async () => {
    const { calls } = api();
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Draw a box' }));
    await user.type(screen.getByRole('textbox', { name: 'Notes' }), '\n- reads ≫ writes');
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT')).toBe(true), { timeout: 3000 });
    const saves = calls.filter((c) => c.method === 'PUT');
    expect(saves).toHaveLength(1);
    expect(saves[0]?.body).toEqual({ scene: { elements: [{ id: 'b', type: 'rectangle' }] }, notes: '- 100M/day\n- reads ≫ writes' });
    expect(await screen.findAllByText('Saved')).not.toHaveLength(0);
    expect(screen.getByText('What the interviewer sees')).toBeInTheDocument();
    expect(screen.getByText('Components: Unlabeled box 1')).toBeInTheDocument();
  });

  it('saves the board before sending an answer', async () => {
    const { calls } = api({ turn: () => ({ lines: [{ type: 'text', text: 'Go on.' }, { type: 'done', session: asking }] }) });
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Draw a box' }));
    await user.type(screen.getByRole('textbox', { name: 'Your answer' }), 'Here is a box.');
    await user.click(screen.getByRole('button', { name: 'Send answer' }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/turns'))).toBe(true));
    const order = calls.filter((c) => c.method !== 'GET').map((c) => c.url.split('/').at(-1));
    expect(order).toEqual(['design', 'turns']);
  });

  it('shows a failed board save and still sends the answer', async () => {
    const { calls } = stubApi((call) => {
      if (call.method === 'GET' && call.url === '/api/sessions/s-1') return { body: asking };
      if (call.method === 'GET' && call.url.endsWith('/diagram')) return { body: { scene: null, issue: null } };
      if (call.method === 'PUT') return { status: 500, body: { error: { code: 'write_failed', message: 'The diagram could not be saved.' } } };
      if (call.url.endsWith('/turns')) return { lines: [{ type: 'text', text: 'Go on.' }, { type: 'done', session: asking }] };
      return undefined;
    });
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Draw a box' }));
    await user.type(screen.getByRole('textbox', { name: 'Your answer' }), 'A box.');
    await user.click(screen.getByRole('button', { name: 'Send answer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The diagram could not be saved.');
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/turns'))).toBe(true));
  });

  it('saves a pending drawing before ending the interview', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { calls } = api({ other: (call) => (call.url.endsWith('/end') ? { body: { ...asking, status: 'ended-early', phase: 'done' } } : undefined) });
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Draw a box' }));
    await user.click(screen.getByRole('button', { name: 'End interview' }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/end'))).toBe(true));
    expect(calls.filter((c) => c.method !== 'GET').map((c) => c.url.split('/').at(-1))).toEqual(['design', 'end']);
  });

  it('retries a failed board save with the next answer', async () => {
    let fail = true;
    const { calls } = stubApi((call) => {
      if (call.method === 'GET' && call.url === '/api/sessions/s-1') return { body: asking };
      if (call.method === 'GET' && call.url.endsWith('/diagram')) return { body: { scene: null, issue: null } };
      if (call.method === 'PUT') return fail ? { status: 500, body: { error: { code: 'write_failed', message: 'Not saved.' } } } : { body: { savedAt: '2026-12-22T09:00:00.000Z', diagram: 'Components: Unlabeled box 1' } };
      if (call.url.endsWith('/turns')) return { lines: [{ type: 'text', text: 'Go on.' }, { type: 'done', session: asking }] };
      return undefined;
    });
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Draw a box' }));
    expect(await screen.findByRole('alert', undefined, { timeout: 3000 })).toHaveTextContent('Not saved.');
    fail = false;
    await user.type(screen.getByRole('textbox', { name: 'Your answer' }), 'A box.');
    await user.click(screen.getByRole('button', { name: 'Send answer' }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/turns'))).toBe(true));
    const saves = calls.filter((c) => c.method === 'PUT');
    expect(saves).toHaveLength(2);
    expect(saves[1]?.body).toEqual(saves[0]?.body);
  });

  it('makes a clicked phase current, and moves on with Next phase', async () => {
    const { calls } = api({ other: (call) => (call.url.endsWith('/phase') ? { body: withPhase((call.body as { phase: 'estimates' | 'wrap-up' }).phase) } : undefined) });
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: /^Wrap-up, upcoming/ }));
    expect(await screen.findByText('Phase: Wrap-up')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next phase' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /^Estimates, upcoming/ }));
    expect(await screen.findByText('Phase: Estimates')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next phase' }));
    expect(calls.filter((c) => c.url.endsWith('/phase')).map((c) => c.body)).toEqual([{ phase: 'wrap-up' }, { phase: 'estimates' }, { phase: 'wrap-up' }]);
  });

  it("shows the interviewer's suggestion with Move on", async () => {
    const { calls } = api({ get: { ...asking, design: { ...design, suggested: 'estimates' } }, other: (call) => (call.url.endsWith('/phase') ? { body: withPhase('estimates') } : undefined) });
    const { user } = open();
    expect(await screen.findByText('The interviewer suggests moving to Estimates.')).toHaveAttribute('role', 'status');
    await user.click(screen.getByRole('button', { name: 'Move on' }));
    expect(calls.find((c) => c.url.endsWith('/phase'))?.body).toEqual({ phase: 'estimates' });
    expect(await screen.findByText('Phase: Estimates')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Move on' })).toBeNull();
  });

  it('ticks the current phase time locally', async () => {
    // Only the clock and intervals are faked, so the time passed is exact however loaded the machine is.
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    api();
    open();
    await screen.findByRole('button', { name: /^Requirements, current, 2:00/ });
    // The tick starts in an effect, which React may run after the button is found: wait for it (031, failed once under load).
    await vi.waitFor(() => expect(vi.getTimerCount()).toBeGreaterThan(0));
    await act(async () => void vi.advanceTimersByTime(5000));
    expect(screen.getByRole('button', { name: 'Requirements, current, 2:05 of 5:00' })).toBeInTheDocument();
  });

  it('shows the diagram read-only and the feedback link after the round ended', async () => {
    api({ get: { ...asking, status: 'completed', phase: 'done' } });
    open();
    expect(await screen.findByRole('link', { name: 'See your feedback' })).toBeInTheDocument();
    expect(await screen.findByRole('group', { name: 'Drawing canvas' })).toHaveAttribute('data-view', 'true');
    expect(screen.getByRole('button', { name: 'Next phase' })).toBeDisabled();
  });
});
