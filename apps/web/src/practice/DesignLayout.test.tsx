import type { DesignView, SessionView } from '@interview-prep/shared';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CanvasProps } from '../design/canvasProps.ts';
import { DesignProblem } from './DesignProblem.tsx';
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

describe('Live system design round in one window (020, 037)', () => {
  it('shows the header phases, the problem with its brief and suggested times, the canvas, the notes and the interviewer docked', async () => {
    api();
    open();
    expect(await screen.findByRole('heading', { level: 1 })).toHaveAccessibleName('System design · Staff engineer');
    const phases = screen.getByRole('group', { name: 'Phases' });
    expect(within(phases).getAllByRole('button').map((b) => b.textContent)).toEqual(['Requirements 2:00 / 5:00', 'Estimates 5m', 'Wrap-up 5m']);
    expect(screen.getByRole('button', { name: 'Requirements, current, 2:00 of 5:00' })).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('combobox', { name: 'Phase' })).toHaveValue('requirements');
    const problem = screen.getByRole('region', { name: 'Problem' });
    expect(within(problem).getByRole('heading', { name: 'Design a URL shortener' })).toBeInTheDocument();
    expect(within(problem).getByText(q1.text)).toBeInTheDocument();
    expect(within(problem).getByRole('list', { name: 'Suggested times' })).toHaveTextContent('Requirements 5m');
    expect(await within(screen.getByRole('region', { name: 'Diagram' })).findByRole('group', { name: 'Drawing canvas' })).toHaveAttribute('data-elements', '1');
    const notes = screen.getByRole('region', { name: 'Notes' });
    expect(within(notes).getByRole('textbox', { name: 'Notes' })).toHaveValue('- 100M/day');
    expect(within(notes).getByRole('status')).toHaveTextContent('Saved as you go');
    const dock = screen.getByRole('region', { name: 'Interviewer' });
    expect(within(dock).getByText(q1.text)).toBeInTheDocument();
    expect(within(dock).getAllByRole('textbox')).toHaveLength(1);
    expect(screen.getByRole('separator', { name: 'Resize problem and diagram' })).toBeInTheDocument();
    expect(screen.getByRole('separator', { name: 'Resize diagram and notes' })).toBeInTheDocument();
    expect(screen.getByRole('tablist', { name: 'Round areas' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Scratchpad' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Next phase' })).toBeNull();
  });

  it('opens the whole conversation from the dock in the Transcript tab', async () => {
    api();
    const { user } = open();
    const dock = await screen.findByRole('region', { name: 'Interviewer' });
    await user.click(within(dock).getByRole('button', { name: 'Transcript' }));
    expect(screen.getByRole('tab', { name: 'Transcript' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('log', { name: 'Conversation' })).toBeInTheDocument();
  });

  it('saves the drawing without deleted elements and the notes, shows the save state, and shows what the interviewer sees', async () => {
    const { calls } = api();
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Draw a box' }));
    await user.type(screen.getByRole('textbox', { name: 'Notes' }), '\n- reads ≫ writes');
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT')).toBe(true), { timeout: 3000 });
    const saves = calls.filter((c) => c.method === 'PUT');
    expect(saves).toHaveLength(1);
    expect(saves[0]?.body).toEqual({ scene: { elements: [{ id: 'b', type: 'rectangle' }] }, notes: '- 100M/day\n- reads ≫ writes' });
    const notes = screen.getByRole('region', { name: 'Notes' });
    await waitFor(() => expect(within(notes).getByRole('status')).toHaveTextContent('Saved'));
    await user.click(within(notes).getByRole('tab', { name: 'What the interviewer sees' }));
    expect(within(notes).getByText('Components: Unlabeled box 1')).toBeInTheDocument();
    // The notes typed so far come back with their tab.
    await user.click(within(notes).getByRole('tab', { name: 'Notes' }));
    expect(within(notes).getByRole('textbox', { name: 'Notes' })).toHaveValue('- 100M/day\n- reads ≫ writes');
  });

  it('folds the notes to their head line with Hide', async () => {
    api();
    const { user } = open();
    const notes = await screen.findByRole('region', { name: 'Notes' });
    await user.click(within(notes).getByRole('button', { name: 'Hide' }));
    expect(within(notes).getByRole('status')).toHaveTextContent('Saved as you go');
    expect(screen.queryByRole('separator', { name: 'Resize diagram and notes' })).toBeNull();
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

  it('shows a failed board save as an alert and still sends the answer', async () => {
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
    expect(within(screen.getByRole('region', { name: 'Notes' })).getByRole('status')).toHaveTextContent('Not saved');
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

  it('makes a clicked phase pill current, and a phase picked in the menu', async () => {
    const { calls } = api({ other: (call) => (call.url.endsWith('/phase') ? { body: withPhase((call.body as { phase: 'estimates' | 'wrap-up' }).phase) } : undefined) });
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: /^Wrap-up, upcoming/ }));
    expect(await screen.findByRole('button', { name: /^Wrap-up, current/ })).toHaveAttribute('aria-current', 'step');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Phase' }), 'estimates');
    expect(await screen.findByRole('button', { name: /^Estimates, current/ })).toBeInTheDocument();
    expect(calls.filter((c) => c.url.endsWith('/phase')).map((c) => c.body)).toEqual([{ phase: 'wrap-up' }, { phase: 'estimates' }]);
  });

  it("shows the interviewer's suggestion with Move on in the dock", async () => {
    const { calls } = api({ get: { ...asking, design: { ...design, suggested: 'estimates' } }, other: (call) => (call.url.endsWith('/phase') ? { body: withPhase('estimates') } : undefined) });
    const { user } = open();
    const dock = await screen.findByRole('region', { name: 'Interviewer' });
    expect(await within(dock).findByText('The interviewer suggests moving to Estimates.')).toHaveAttribute('role', 'status');
    await user.click(within(dock).getByRole('button', { name: 'Move on' }));
    expect(calls.find((c) => c.url.endsWith('/phase'))?.body).toEqual({ phase: 'estimates' });
    expect(await screen.findByRole('button', { name: /^Estimates, current/ })).toBeInTheDocument();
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

  it('resizes the panes with the keyboard and keeps the design sizes apart from the coding round', async () => {
    localStorage.clear();
    api();
    const { user } = open();
    const bar = await screen.findByRole('separator', { name: 'Resize problem and diagram' });
    bar.focus();
    await user.keyboard('{ArrowLeft}');
    expect(bar).toHaveAttribute('aria-valuenow', '33');
    const notesBar = screen.getByRole('separator', { name: 'Resize diagram and notes' });
    notesBar.focus();
    await user.keyboard('{ArrowUp}');
    expect(notesBar).toHaveAttribute('aria-valuenow', '35');
    expect(JSON.parse(localStorage.getItem('interview-prep.workspace.design')!)).toEqual({ problem: 33, console: 35 });
    expect(localStorage.getItem('interview-prep.workspace.round')).toBeNull();
  });

  it('moves between problem, interviewer, diagram and notes with F6, and ? lists the shortcuts', async () => {
    api();
    const { user } = open();
    await screen.findByRole('group', { name: 'Drawing canvas' });
    screen.getByRole('button', { name: 'Keyboard shortcuts' }).focus();
    for (const name of ['Problem', 'Interviewer', 'Diagram', 'Notes']) {
      await user.keyboard('{F6}');
      expect(document.activeElement).toBe(screen.getByRole('region', { name }));
    }
    screen.getByRole('button', { name: 'Keyboard shortcuts' }).focus();
    await user.keyboard('?');
    const dialog = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
    expect(within(dialog).getByText('Move between problem, interviewer, diagram and notes')).toBeInTheDocument();
    expect(within(dialog).queryByText('Run tests')).toBeNull();
  });

  it('opens only the shortcuts list on ? from the canvas, not the canvas help as well', async () => {
    api();
    const { user } = open();
    const canvas = await screen.findByRole('group', { name: 'Drawing canvas' });
    const canvasKeys = vi.fn();
    canvas.addEventListener('keydown', canvasKeys);
    within(canvas).getByRole('button', { name: 'Draw a box' }).focus();
    await user.keyboard('?');
    expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeInTheDocument();
    expect(canvasKeys).not.toHaveBeenCalled();
  });

  it('hides the brief with the interviewer text, keeping the question and the suggested times', () => {
    render(<DesignProblem view={{ ...asking, design }} hideText />);
    expect(screen.getByRole('heading', { name: 'Design a URL shortener' })).toBeInTheDocument();
    expect(screen.queryByText(q1.text)).toBeNull();
    expect(screen.getByText('Text hidden')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Suggested times' })).toHaveTextContent('Wrap-up 5m');
  });

  it('shows the diagram and notes read-only and the feedback link in the dock after the round ended', async () => {
    api({ get: { ...asking, status: 'completed', phase: 'done' } });
    open();
    const dock = await screen.findByRole('region', { name: 'Interviewer' });
    expect(await within(dock).findByRole('link', { name: 'See your feedback' })).toBeInTheDocument();
    expect(await screen.findByRole('group', { name: 'Drawing canvas' })).toHaveAttribute('data-view', 'true');
    expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveAttribute('readonly');
    expect(screen.queryByRole('button', { name: 'End interview' })).toBeNull();
  });
});
