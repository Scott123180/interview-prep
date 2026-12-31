import { screen, waitFor, within } from '@testing-library/react';
import type { FeedbackView } from '@interview-prep/shared';
import { describe, expect, it, vi } from 'vitest';
import type { EditorProps } from '../coding/editorProps.ts';
import type { CanvasProps } from '../design/canvasProps.ts';
import { type Reply, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { feedbackView, graded, sessionView } from './fixtures.ts';
import { SessionScreen } from './SessionScreen.tsx';

const VIEW_URL = '/api/sessions/s-1/feedback';

// Excalidraw stays out of component tests (020).
vi.mock('../design/LazyCanvas.tsx', () => ({
  LazyCanvas: ({ label, initialElements, viewMode }: CanvasProps & { label: string }) => <div role="group" aria-label={label} data-elements={initialElements.length} data-view={String(Boolean(viewMode))} />,
}));

// CodeMirror stays out of component tests (021).
vi.mock('../coding/LazyEditor.tsx', () => ({
  LazyEditor: ({ value, label, readOnly }: EditorProps) => <textarea aria-label={label} value={value} readOnly={readOnly} />,
}));

function api(view: FeedbackView | Reply, onDelete: Reply = { body: { deleted: 's-1' } }, diagram: Reply = { body: { scene: null, issue: null } }) {
  return stubFetch((call) => {
    if (call.method === 'GET' && call.url === '/api/sessions/s-1/diagram') return diagram;
    if (call.method === 'GET' && call.url === VIEW_URL) return 'state' in view ? { body: view } : view;
    if (call.method === 'DELETE' && call.url === '/api/sessions/s-1') return onDelete;
    return undefined;
  });
}

const open = () => renderRoute('/history/s-1', '/history/:id', <SessionScreen />);
const location = () => screen.getByTestId('location');

describe('Session page: transcript and notes', () => {
  it('shows the facts and one section per question with every entry in order, then the closing', async () => {
    api(feedbackView());
    open();

    expect(await screen.findByRole('heading', { level: 1, name: /^Behavioral mock — Dec 9$/ })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'About this session' })).toHaveTextContent('Hiring manager');
    const first = screen.getByRole('region', { name: 'Q1 · Leading an incident' });
    expect(within(first).getAllByRole('paragraph').map((p) => p.textContent)).toEqual([
      'Interviewer: Tell me about an incident you led.',
      'You: During a canary rollout errors jumped.',
      'Interviewer (follow-up): What changed afterwards?',
      'You: We added an automatic rollback.',
    ]);
    expect(screen.getByRole('region', { name: 'Closing' })).toHaveTextContent('Interviewer: Thanks for your time.');
    expect(screen.queryByRole('heading', { name: 'Delivery' })).toBeNull();
  });

  it('shows the small talk as its own section before Q1 (028)', async () => {
    const base = feedbackView();
    const smallTalk = [
      { speaker: 'interviewer', kind: 'small-talk', question: 0, text: 'Hi! Busy week?' },
      { speaker: 'you', kind: 'answer', question: 0, text: 'Very, but good.' },
    ] as const;
    api(feedbackView({ session: { ...base.session, transcript: [...smallTalk, ...base.session.transcript] } }));
    open();

    const section = await screen.findByRole('region', { name: 'Small talk' });
    expect(within(section).getAllByRole('paragraph').map((p) => p.textContent)).toEqual(['Interviewer: Hi! Busy week?', 'You: Very, but good.']);
    expect(screen.getAllByRole('region').map((r) => r.getAttribute('aria-labelledby')).filter((id) => id?.startsWith('transcript-')).slice(0, 2)).toEqual(['transcript-small-talk', 'transcript-q-1']);
  });

  it('says which loop a loop round belongs to (023)', async () => {
    const view = feedbackView();
    api({ ...view, session: { ...view.session, setup: { ...view.session.setup, loop: { id: 'x-loop', round: 1, of: 3 } } } });
    open();
    expect(await screen.findByText(/Part of a full loop:/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'round 1 of 3' })).toHaveAttribute('href', '/loops/x-loop');
  });

  it('shows a Delivery card for a session answered by voice (016)', async () => {
    const delivery = [{ answer: 2, seconds: 90, words: 210, wpm: 140, fillers: { total: 3, counts: { um: 3 } }, pauses: { count: 1, longest: 2.5 } }];
    api(feedbackView({ session: sessionView({ delivery }) }));
    open();

    const card = await screen.findByRole('region', { name: 'Delivery' });
    expect(within(card).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Answered by voice: 1 of 3 answers',
      'Speaking time 1:30',
      'Average pace 140 words/min',
      'Fillers 3 (2 per minute)',
      'Long pauses 1',
    ]);
  });

  it('plays a kept answer recording next to its answer, and none without one (017)', async () => {
    const delivery = [{ answer: 1, ...{ seconds: 90, words: 210, wpm: 140, fillers: { total: 3, counts: { um: 3 } }, pauses: { count: 1, longest: 2.5 } }, audio: 'audio/answer-1.webm' }, { answer: 2, ...{ seconds: 90, words: 210, wpm: 140, fillers: { total: 3, counts: { um: 3 } }, pauses: { count: 1, longest: 2.5 } } }];
    api(feedbackView({ session: sessionView({ delivery }) }));
    open();

    const players = await screen.findAllByRole('figure', { name: 'Your answer, recorded' });
    expect(players).toHaveLength(1);
    expect(players[0]!.querySelector('audio')).toHaveAttribute('src', '/api/sessions/s-1/audio/answer-1.webm');
    expect(players[0]!.previousElementSibling).toHaveTextContent(/^You:/);
  });

  it('shows each question’s score when graded and links to the attempts of questions that still exist', async () => {
    api(graded());
    open();

    const first = await screen.findByRole('region', { name: 'Q1 · Leading an incident' });
    expect(within(first).getByText('4/5')).toBeInTheDocument();
    expect(within(first).getByRole('link', { name: 'All attempts' })).toHaveAttribute('href', '/question-bank/questions/q-incident#attempts');
    const second = screen.getByRole('region', { name: 'Q2 · Unclear requirements' });
    expect(within(second).getByText('3/5')).toBeInTheDocument();
    expect(within(second).queryByRole('link', { name: 'All attempts' })).toBeNull();
  });

  it('links no attempts for a question gone from the content, also before grading', async () => {
    api(feedbackView({ missingQuestions: ['q-gone'] }));
    open();

    const second = await screen.findByRole('region', { name: 'Q2 · Unclear requirements' });
    expect(within(second).queryByRole('link', { name: 'All attempts' })).toBeNull();
    expect(within(screen.getByRole('region', { name: 'Q1 · Leading an incident' })).getByRole('link', { name: 'All attempts' })).toBeInTheDocument();
  });

  it('shows the scratchpad as written, or says it was empty', async () => {
    api(feedbackView());
    open();
    expect(await screen.findByText('canary: 4% errors')).toBeInTheDocument();
  });

  it('says the scratchpad was empty', async () => {
    api(feedbackView({ session: sessionView({ scratchpad: '' }) }));
    open();
    expect(await screen.findByText('Your scratchpad was empty.')).toBeInTheDocument();
  });

  it('says when nothing was said', async () => {
    api(feedbackView({ session: sessionView({ transcript: [], questions: [] }), blocked: 'Nothing to grade: no question was answered in this session.' }));
    open();
    expect(await screen.findByText('Nothing was said in this session.')).toBeInTheDocument();
    expect(screen.getByText('Nothing to grade: no question was answered in this session.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Grade this session' })).toBeNull();
  });
});

describe('Session page: the report', () => {
  it('links to the report with its signal when graded', async () => {
    api(graded());
    open();
    expect(await screen.findByText('Lean hire at Senior EM')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See feedback report' })).toHaveAttribute('href', '/feedback/s-1');
  });

  it('offers Grade this session, which opens the feedback screen and starts grading', async () => {
    api(feedbackView());
    const { user } = open();

    await user.click(await screen.findByRole('link', { name: 'Grade this session' }));

    expect(location()).toHaveTextContent('/feedback/s-1');
    expect(location()).toHaveAttribute('data-state', JSON.stringify({ grade: true }));
  });

  it('points to the running grade and to an unreadable report', async () => {
    api(feedbackView({ state: 'grading', step: 'grading' }));
    open();
    expect(await screen.findByRole('link', { name: 'See progress' })).toHaveAttribute('href', '/feedback/s-1');
  });

  it('says the report file cannot be read', async () => {
    api(feedbackView({ state: 'invalid', issue: { file: '/lib/f.md', field: 'signal', message: 'bad' } }));
    open();
    expect(await screen.findByText('The report file cannot be read.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open the report' })).toHaveAttribute('href', '/feedback/s-1');
  });

  it('says the session was not found', async () => {
    api({ status: 404, body: { error: { code: 'not_found', message: 'No practice session "s-1".' } } });
    open();
    expect(await screen.findByRole('heading', { level: 1, name: 'Session not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to History' })).toHaveAttribute('href', '/history');
  });

  it('forwards a solo coding attempt to its own read-only page (036)', async () => {
    api({ status: 409, body: { error: { code: 'not_interview', message: 'This is a solo coding attempt.' } } });
    open();
    await waitFor(() => expect(location()).toHaveTextContent('/history/solo/s-1'));
  });
});

describe('Session page: delete', () => {
  it('asks inline, and Cancel keeps the session', async () => {
    const calls = api(feedbackView());
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Delete session' }));
    const confirm = screen.getByRole('group', { name: 'Confirm delete' });
    expect(confirm).toHaveTextContent('Delete this session? Its transcript, notes and report are removed from your library.');
    await user.click(within(confirm).getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('group', { name: 'Confirm delete' })).toBeNull();
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
  });

  it('deletes after confirmation and returns to History with a status', async () => {
    const calls = api(feedbackView());
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Delete session' }));
    await user.click(within(screen.getByRole('group', { name: 'Confirm delete' })).getByRole('button', { name: 'Delete session' }));

    expect(calls.filter((c) => c.method === 'DELETE').map((c) => c.url)).toEqual(['/api/sessions/s-1']);
    expect(location()).toHaveTextContent('/history');
    expect(location()).toHaveAttribute('data-state', JSON.stringify({ status: 'Deleted the session from Dec 9.' }));
  });

  it('shows a refusal', async () => {
    api(feedbackView(), { status: 409, body: { error: { code: 'session_busy', message: 'This session is being graded. Delete it once grading finishes.' } } });
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Delete session' }));
    await user.click(within(screen.getByRole('group', { name: 'Confirm delete' })).getByRole('button', { name: 'Delete session' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This session is being graded.');
    expect(location()).toHaveTextContent('/history/s-1');
  });
});

describe('Session page: system design round (020)', () => {
  const design = { phase: 'wrap-up' as const, phases: [], suggested: null, diagram: 'Components: Client; API server', notes: '- 100M/day' };
  const designView = () => feedbackView({ session: sessionView({ design, scratchpad: 'unused' }) });

  it('shows the final diagram read-only with its text form, and the notes in place of the scratchpad', async () => {
    api(designView(), undefined, { body: { scene: { elements: [{ id: 'a', type: 'rectangle' }] }, issue: null } });
    open();
    expect(await screen.findByRole('group', { name: 'Final diagram (read-only)' })).toHaveAttribute('data-view', 'true');
    expect(screen.getByText('Diagram as text')).toBeInTheDocument();
    expect(screen.getByText('Components: Client; API server')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Notes' })).getByText('- 100M/day')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Scratchpad' })).toBeNull();
  });

  it('says when nothing was drawn, or why the diagram cannot be shown', async () => {
    api(designView());
    open();
    expect(await screen.findByText('Nothing was drawn.')).toBeInTheDocument();
  });

  it('names the problem with an unreadable diagram file', async () => {
    api(designView(), undefined, { body: { scene: null, issue: 'diagram.excalidraw: elements.0.id: Invalid input' } });
    open();
    expect(await screen.findByText('The diagram cannot be shown: diagram.excalidraw: elements.0.id: Invalid input')).toBeInTheDocument();
  });
});

describe('Session page: coding round (021)', () => {
  const final = { mode: 'submit' as const, language: 'typescript' as const, status: 'completed' as const, message: null, passed: 1, total: 1, hidden: { passed: 3, total: 4 }, output: '', durationMs: 20, atMs: 1_500_000, auto: true, tests: [{ name: 'Example 1', input: '[1, 2], 3', expected: '[0, 1]', actual: '[0, 1]', passed: true, stdout: '', error: null, ms: 0.1 }] };
  const coding = { problem: null, language: 'typescript' as const, code: { typescript: 'export function f() { return [0, 1]; }\n' }, phase: 'wrap-up' as const, phases: [], suggested: null, hints: [], nudges: [], lastRun: final, final, running: false, silenceMs: 60_000 };

  it('shows the final code read-only and the final test results in place of the scratchpad', async () => {
    api(feedbackView({ session: sessionView({ coding, scratchpad: 'unused' }) }));
    open();
    const code = await screen.findByRole('textbox', { name: 'Final code, TypeScript' });
    expect(code).toHaveValue(coding.code.typescript);
    expect(code).toHaveAttribute('readonly');
    expect(within(screen.getByRole('region', { name: 'Test results' })).getByText('Submit: 1 of 1 visible tests passed · hidden tests: 3 of 4 passed')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Scratchpad' })).toBeNull();
  });
});
