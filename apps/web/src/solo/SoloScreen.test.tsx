import type { SoloAttemptView } from '@interview-prep/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EditorProps } from '../coding/editorProps.ts';
import { passingRun, runtimesView } from '../practice/fixtures.ts';
import { type Call, type Reply, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { attemptView, problemsView, problemView, row } from './fixtures.ts';
import { SoloScreen } from './SoloScreen.tsx';

vi.mock('../coding/LazyEditor.tsx', () => ({
  LazyEditor: ({ value, label, readOnly, onChange }: EditorProps) => <textarea aria-label={label} value={value} readOnly={readOnly} onChange={(e) => onChange?.(e.target.value)} />,
}));

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

const PROBLEM = '/api/solo/problems/coding-two-payments';
const ATTEMPT = '/api/solo/attempts/2026-12-31-solo-coding-two-payments';
const submitted = { ...passingRun, mode: 'submit' as const, hidden: { passed: 7, total: 7 } };
const solved = attemptView({ status: 'completed', result: 'solved', runs: 1, submits: 1, lastRun: submitted, lastSubmit: submitted, unlocked: true, allHints: ['Map.', 'Seen.', 'Code.'], complexity: { time: 'O(n)', space: 'O(n)' }, solved: { atMs: 845_000, language: 'python', firstSubmit: true, passed: 1, total: 1, hiddenPassed: 7, hiddenTotal: 7 } });

function api(view = problemView(), other?: (call: Call) => Reply | undefined) {
  return stubFetch((call) => {
    if (call.url === PROBLEM) return { body: view };
    if (call.url === '/api/coding/runtimes') return { body: runtimesView() };
    if (call.method === 'POST' && call.url === '/api/solo/attempts') return { status: 201, body: attemptView({ code: { python: (call.body as { code: string }).code } }) };
    if (call.method === 'PUT' && call.url === `${ATTEMPT}/code`) return { body: { savedAt: '2026-12-31T09:00:00.000Z' } };
    return other?.(call);
  });
}
const open = (path = '/solo/coding-two-payments') => renderRoute(path, '/solo/:questionId', <SoloScreen />);

describe('the solving screen (036)', () => {
  it('shows the problem without an interviewer, phases, Pause or End, and saves nothing on open', async () => {
    const calls = api();
    open();
    expect(await screen.findByRole('heading', { level: 1, name: 'Find two payments that add up to a refund' })).toBeInTheDocument();
    expect(screen.getByText('Hashing')).toBeInTheDocument();
    expect(screen.getByText('The hash map trade-off.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Interviewer' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Phases' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Pause' })).toBeNull();
    expect(screen.getByRole('radio', { name: 'Off' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('link', { name: '← Problems' })).toHaveAttribute('href', '/practice?tab=solve');
    // Submit is the primary action here.
    expect(screen.getByRole('button', { name: 'Submit' })).toHaveClass('button-primary');
    await screen.findByRole('textbox', { name: 'Code editor, Python' });
    expect(calls.filter((c) => c.method !== 'GET')).toEqual([]);
  });

  it('creates the attempt at the first edit, then saves later edits to it', async () => {
    const calls = api();
    open();
    const editor = await screen.findByRole('textbox', { name: 'Code editor, Python' });
    fireEvent.change(editor, { target: { value: 'def twoPayments(p, r):\n    return [0]\n' } });
    await waitFor(() => expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({ question: 'coding-two-payments', language: 'python', code: 'def twoPayments(p, r):\n    return [0]\n', timer: 'off' }), { timeout: 2000 });
    fireEvent.change(editor, { target: { value: 'def twoPayments(p, r):\n    return [0, 3]\n' } });
    await waitFor(() => expect(calls.find((c) => c.method === 'PUT')?.body).toMatchObject({ language: 'python', code: 'def twoPayments(p, r):\n    return [0, 3]\n' }), { timeout: 2000 });
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1);
  });

  it('drops fresh=1 from the address once the fresh attempt exists, so a reload resumes it', async () => {
    const calls = api();
    window.history.replaceState(null, '', '/solo/coding-two-payments?language=python&fresh=1');
    open('/solo/coding-two-payments?language=python&fresh=1');
    const editor = await screen.findByRole('textbox', { name: 'Code editor, Python' });
    fireEvent.change(editor, { target: { value: 'def twoPayments(p, r):\n    return [1]\n' } });
    await waitFor(() => expect(calls.some((c) => c.method === 'POST')).toBe(true), { timeout: 2000 });
    await waitFor(() => expect(window.location.search).toBe('?language=python'));
    window.history.replaceState(null, '', '/');
  });

  it('submits, opens the Result tab, reviews on request and shows the reference after the Submit', async () => {
    let attempt: SoloAttemptView = solved;
    const calls = api(problemView(), (call) => {
      if (call.url === `${ATTEMPT}/run`) return { body: { result: submitted, attempt } };
      if (call.url === `${ATTEMPT}/review`) return { body: (attempt = { ...solved, review: { summary: 'Correct and linear.', verdict: 'correct', complexity: { time: 'O(n)', space: 'O(n)', matches: true, note: '' }, comments: [{ line: 2, text: 'Name it seen.' }], at: '2026-12-31T09:20:00.000Z', ai: { provider: 'fake', model: 'm', effort: 'high' } } }) };
      if (call.url === `${ATTEMPT}/reference`) return { body: { ...attempt, referenceAtMs: 900_000, reference: 'def twoPayments(payments, refund):\n    seen = {}\n' } };
      return undefined;
    });
    const { user } = open();
    await screen.findByRole('textbox', { name: 'Code editor, Python' });
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByRole('tab', { name: 'Result' })).toHaveAttribute('aria-selected', 'true');
    expect(calls.find((c) => c.url === `${ATTEMPT}/run`)?.body).toMatchObject({ mode: 'submit', language: 'python' });
    const result = screen.getByRole('region', { name: 'Test results' });
    expect(within(result).getByRole('heading', { name: 'Solved' })).toBeInTheDocument();
    expect(result).toHaveTextContent('examples 1 of 1 · hidden tests 7 of 7 · Python · 14:05 · 0 hints · first Submit');
    expect(result).toHaveTextContent('Reference complexity O(n) time · O(n) space');
    expect(result).toHaveTextContent('Sends the problem, your Python code and the latest results to the grader (the fake provider (test mode), claude-opus-5-5, effort high).');
    await user.click(within(result).getByRole('button', { name: 'Review my solution' }));
    expect(await within(result).findByText('Line 2: Name it seen.')).toBeInTheDocument();
    await user.click(within(result).getByRole('button', { name: 'Show reference solution (Python)' }));
    expect(await within(result).findByRole('textbox', { name: 'Reference solution, Python' })).toHaveValue('def twoPayments(payments, refund):\n    seen = {}\n');
  });

  it('shows a review failure with Try again', async () => {
    api(problemView({ attempt: solved }), (call) => (call.url === `${ATTEMPT}/review` ? { status: 502, body: { error: { code: 'ai_failed', message: 'The review could not be written: timed out.' } } } : undefined));
    const { user } = open();
    await user.click(await screen.findByRole('tab', { name: 'Result' }));
    await user.click(screen.getByRole('button', { name: 'Review my solution' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The review could not be written: timed out.');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('resumes the open attempt, shows hints one at a time and Show approach opens all of them', async () => {
    const open1 = attemptView({ code: { python: 'resumed code' } });
    const calls = api(problemView({ attempt: open1, status: 'attempted' }), (call) => {
      if (call.url === `${ATTEMPT}/hints`) return { body: { ...open1, hints: [{ rung: 1, atMs: 90_000, text: 'Use a map.', source: 'prepared' }] } };
      if (call.url === `${ATTEMPT}/approach`) return { body: { ...open1, approachAtMs: 95_000, unlocked: true, allHints: ['Use a map.', 'Look back.', 'Code it.'], complexity: { time: 'O(n)', space: 'O(n)' } } };
      return undefined;
    });
    const { user } = open();
    expect(await screen.findByRole('textbox', { name: 'Code editor, Python' })).toHaveValue('resumed code');
    expect(screen.getByText('Attempted')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /^Hints/ }));
    await user.click(screen.getByRole('button', { name: 'Show hint 1 of 3' }));
    expect(await screen.findByText('Use a map.')).toBeInTheDocument();
    expect(screen.getByText('Hints carry no score here. The attempt notes how many you used.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show approach' }));
    const all = await screen.findByRole('region', { name: 'All hints' });
    expect(within(all).getAllByRole('listitem')).toHaveLength(3);
    expect(all).toHaveTextContent('Reference complexity: O(n) time · O(n) space');
    expect(calls.some((c) => c.method === 'POST' && c.url === '/api/solo/attempts')).toBe(false);
  });

  it('shows a stopwatch or a countdown by difficulty, and lists earlier attempts', async () => {
    api(problemView({ attempts: [{ id: 'old', startedAt: '2026-12-28T09:00:00.000Z', language: 'typescript', result: 'not-solved', timeMs: 1_320_000, solveMs: null, hints: 2, hidden: { passed: 3, total: 7 } }] }));
    const { user } = open();
    await user.click(await screen.findByRole('radio', { name: 'Countdown 15 minutes' }));
    expect(screen.getByRole('timer', { name: 'Time' })).toHaveTextContent(/^1[45]:\d\d left$/);
    await user.click(screen.getByRole('radio', { name: 'Stopwatch' }));
    expect(screen.getByRole('timer', { name: 'Time' })).toHaveTextContent(/^0:0\d$/);
    await user.click(screen.getByRole('tab', { name: /^Attempts/ }));
    expect(screen.getByRole('link', { name: 'Dec 28 · TypeScript · not solved · hidden 3 of 7 · 22:00 · 2 hints' })).toHaveAttribute('href', '/history/solo/old');
  });

  it('goes to the next problem in the filter, skipping this one', async () => {
    api(problemView(), (call) => (call.url === '/api/solo/problems' ? { body: problemsView({ level: null, problems: [row('coding-two-payments'), row('z', { title: 'Zebra' })] }) } : undefined));
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Next problem →' }));
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/solo/z'));
  });
});
