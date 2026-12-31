import type { SessionView } from '@interview-prep/shared';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EditorProps } from '../coding/editorProps.ts';
import { codingView, passingRun, runtimesView, sessionView } from './fixtures.ts';
import { LiveSessionScreen } from './LiveSessionScreen.tsx';
import { type Call, type Reply, renderAt, stubApi } from './testing.tsx';

// CodeMirror stays out of component tests: a stand-in textarea with the editor's name and value.
vi.mock('../coding/LazyEditor.tsx', () => ({
  LazyEditor: ({ value, label, readOnly, onChange }: EditorProps) => <textarea aria-label={label} value={value} readOnly={readOnly} onChange={(e) => onChange?.(e.target.value)} />,
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const MIN = 60_000;
const q1 = { speaker: 'interviewer', kind: 'question', question: 1, text: 'Hi. Find two payments that add up to a refund.' } as const;
const asking = sessionView({
  setup: { ...sessionView().setup, type: 'coding', level: 'senior', length: { kind: 'minutes', minutes: 45 } },
  labels: { type: 'Coding', level: 'Senior', persona: 'Staff engineer' },
  phase: 'answer', questionNumber: 1, questionCount: 1, remainingMs: 40 * MIN,
  transcript: [q1], questions: [{ id: 'coding-two-payments', title: 'Find two payments that add up to a refund' }], coding: codingView,
});
const runtimes = runtimesView();

function api(routes: { get?: SessionView; other?: (call: Call) => Reply | undefined } = {}) {
  return stubApi((call) => {
    if (call.method === 'GET' && call.url === '/api/sessions/s-1') return { body: routes.get ?? asking };
    if (call.url === '/api/coding/runtimes') return { body: runtimes };
    if (call.method === 'PUT' && call.url.endsWith('/code')) return { body: { savedAt: '2026-12-22T09:00:00.000Z' } };
    return routes.other?.(call);
  });
}

const open = (user = userEvent.setup()) => renderAt('/live/s-1', '/live/:id', <LiveSessionScreen />, user);

describe('Live coding round (021)', () => {
  it('shows the problem, examples, constraints, hints, phases, the editor with the starter code and the interviewer', async () => {
    api();
    open();
    const phases = await screen.findByRole('group', { name: 'Phases' });
    expect(within(phases).getAllByRole('button').map((b) => b.textContent)).toEqual(['Clarify 1:00 / 5:00', 'Approach 5m', 'Code 20m']);
    const problem = screen.getByRole('region', { name: 'Problem' });
    expect(within(problem).getByText('easy')).toBeInTheDocument();
    expect(within(problem).getByText('twoPayments([1250, 399, 5000, 850, 2100], 2100) → [0, 3]')).toBeInTheDocument();
    expect(within(problem).getByText('0 ≤ n ≤ 10⁵')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Hints 0 of 3' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clarify, current, 1:00 of 5:00' })).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('combobox', { name: 'Phase' })).toHaveValue('clarify');
    expect(screen.getByRole('textbox', { name: 'Code editor, Python' })).toHaveValue('def twoPayments(payments, refund):\n    return []\n');
    expect(screen.getByText(/Tab indents. Press Escape, then Tab, to leave the editor./)).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Test results' })).getByText('Not run yet')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Interviewer' })).getByText(q1.text)).toBeInTheDocument();
  });

  it('autosaves the code, switches language to the other starter, and runs the tests with the current code', async () => {
    const ran: Call[] = [];
    const { calls } = api({
      other: (call) => {
        if (!call.url.endsWith('/run')) return undefined;
        ran.push(call);
        return { body: { result: passingRun, session: { ...asking, coding: { ...codingView, lastRun: passingRun } } } };
      },
    });
    const { user } = open();
    const editor = await screen.findByRole('textbox', { name: 'Code editor, Python' });
    fireEvent.change(editor, { target: { value: 'def twoPayments(p, r):\n    return [0, 3]\n' } });
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT' && c.url.endsWith('/code'))).toBe(true), { timeout: 2000 });
    expect(calls.find((c) => c.url.endsWith('/code'))?.body).toEqual({ language: 'python', code: 'def twoPayments(p, r):\n    return [0, 3]\n' });
    await user.click(screen.getByRole('button', { name: 'Run tests' }));
    expect(ran[0]?.body).toEqual({ mode: 'run', language: 'python', code: 'def twoPayments(p, r):\n    return [0, 3]\n' });
    const tests = screen.getByRole('region', { name: 'Test results' });
    expect(await within(tests).findByText('Run: 1 of 1 examples passed')).toBeInTheDocument();
    expect(within(tests).getByText('Pass')).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'typescript');
    expect(screen.getByRole('textbox', { name: 'Code editor, TypeScript' })).toHaveValue(codingView.problem!.languages.typescript!.starter);
    await waitFor(() => expect(calls.filter((c) => c.url.endsWith('/code')).at(-1)?.body).toMatchObject({ language: 'typescript' }));
  });

  it('shows failing tests with expected and actual, hidden counts, and a typed runner status', async () => {
    const failing = { ...passingRun, mode: 'submit' as const, status: 'timeout' as const, message: 'Stopped after 5 s: your code took too long.', passed: 0, hidden: { passed: 0, total: 4 }, tests: [{ ...passingRun.tests[0]!, passed: false, actual: null, error: null }] };
    api({ get: { ...asking, coding: { ...codingView, lastRun: failing } } });
    open();
    const tests = await screen.findByRole('region', { name: 'Test results' });
    expect(within(tests).getByText('Submit: Stopped after 5 s: your code took too long. · 0 of 1 visible tests passed · hidden tests: 0 of 4 passed')).toBeInTheDocument();
    expect(within(tests).getByText('Fail')).toBeInTheDocument();
    expect(within(tests).getByText('nothing')).toBeInTheDocument();
  });

  it('resets to the starter code only after confirming', async () => {
    api();
    const { user } = open();
    const editor = await screen.findByRole('textbox', { name: 'Code editor, Python' });
    fireEvent.change(editor, { target: { value: 'print(1)' } });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    await user.click(screen.getByRole('button', { name: 'Reset to starter' }));
    expect(editor).toHaveValue('print(1)');
    await user.click(screen.getByRole('button', { name: 'Reset to starter' }));
    expect(confirm).toHaveBeenCalledWith('Replace your Python code with the starter code?');
    expect(editor).toHaveValue(codingView.problem!.languages.python!.starter);
  });

  it('says when the language is not set up, with a link to Settings', async () => {
    stubApi((call) => {
      if (call.method === 'GET' && call.url === '/api/sessions/s-1') return { body: asking };
      if (call.url === '/api/coding/runtimes') return { body: runtimesView(['python']) };
      return undefined;
    });
    open();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Python is not set up yet.');
    expect(within(screen.getByRole('combobox', { name: 'Language' })).getAllByRole('option').map((o) => o.textContent)).toEqual(['Python (not set up)', 'TypeScript', 'Go']);
    expect(within(alert).getByRole('link', { name: 'Open Settings › Code runner' })).toHaveAttribute('href', '/settings#code-runner-title');
  });

  it('reads the runtimes again after a run, so a language set up meanwhile is ready (033)', async () => {
    let setUp = false;
    stubApi((call) => {
      if (call.method === 'GET' && call.url === '/api/sessions/s-1') return { body: asking };
      if (call.url === '/api/coding/runtimes') return { body: setUp ? runtimesView() : runtimesView(['python']) };
      if (call.url.endsWith('/run')) return { body: { result: passingRun, session: { ...asking, coding: { ...codingView, lastRun: passingRun } } } };
      if (call.method === 'PUT' && call.url.endsWith('/code')) return { body: { savedAt: '2026-12-22T09:00:00.000Z' } };
      return undefined;
    });
    const { user } = open();
    expect(await screen.findByRole('alert')).toHaveTextContent('Python is not set up yet.');
    setUp = true;
    await user.click(screen.getByRole('button', { name: 'Run tests' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('offers only the languages the problem has, with each one\'s signature and starter (033)', async () => {
    api();
    const { user } = open();
    const picker = await screen.findByRole('combobox', { name: 'Language' });
    expect(within(picker).getAllByRole('option').map((o) => o.textContent)).toEqual(['Python', 'TypeScript', 'Go']);
    await user.selectOptions(picker, 'go');
    expect(screen.getByRole('textbox', { name: 'Code editor, Go' })).toHaveValue(codingView.problem!.languages.go!.starter);
    expect(screen.getByText('func twoPayments(payments []int, refund int) []int')).toBeInTheDocument();
  });

  it('reveals a hint and shows it with its time', async () => {
    const shown = { rung: 1, atMs: 90_000, text: 'For each payment, which other amount completes the refund?', source: 'prepared' as const };
    api({ other: (call) => (call.url.endsWith('/hints') ? { body: { hint: shown, note: null, session: { ...asking, coding: { ...codingView, hints: [shown] } } } } : undefined) });
    const { user } = open();
    await user.click(await screen.findByRole('tab', { name: /^Hints/ }));
    await user.click(screen.getByRole('button', { name: 'Reveal hint 1 of 3' }));
    expect(await screen.findByText(shown.text)).toBeInTheDocument();
    expect(screen.getByText('Hint 1 · 1:30')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reveal hint 2 of 3' })).toBeInTheDocument();
  });

  it('restarts the silent time when a hint is revealed (T035)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const shown = { rung: 1, atMs: 12_000, text: 'Think about a map.', source: 'prepared' as const };
    api({ other: (call) => (call.url.endsWith('/hints') ? { body: { hint: shown, note: null, session: { ...asking, coding: { ...codingView, hints: [shown] } } } } : undefined) });
    const { user } = open(userEvent.setup({ advanceTimers: vi.advanceTimersByTime }));
    await screen.findByRole('group', { name: 'Phases' });
    await screen.findByRole('textbox', { name: 'Code editor, Python' }); // the editor chunk loads first
    await act(async () => void vi.advanceTimersByTime(12_000));
    expect(screen.getByText(/^Silent 0:1\d$/)).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /^Hints/ }));
    await user.click(screen.getByRole('button', { name: 'Reveal hint 1 of 3' }));
    await screen.findByText('Think about a map.');
    expect(screen.queryByText(/^Silent/)).toBeNull();
  });

  it('shows the silent time after 10 s and nudges once after the silence', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const nudged = { ...asking, transcript: [q1, { speaker: 'interviewer', kind: 'follow-up', question: 1, text: 'What are you thinking right now?' } as const] };
    const { calls } = api({ other: (call) => (call.url.endsWith('/nudge') ? { body: nudged } : undefined) });
    open(userEvent.setup({ advanceTimers: vi.advanceTimersByTime }));
    await screen.findByRole('group', { name: 'Phases' });
    await screen.findByRole('textbox', { name: 'Code editor, Python' }); // the editor chunk loads first
    await act(async () => void vi.advanceTimersByTime(12_000));
    expect(screen.getByText(/^Silent 0:1\d$/)).toBeInTheDocument();
    await act(async () => void vi.advanceTimersByTime(50_000));
    await waitFor(() => expect(calls.filter((c) => c.url.endsWith('/nudge'))).toHaveLength(1));
    expect(await within(screen.getByRole('region', { name: 'Interviewer' })).findAllByText(/What are you thinking right now\?/)).not.toHaveLength(0);
    expect(screen.queryByText(/^Silent/)).toBeNull();
  });
});

describe('the problem statement (021)', () => {
  it('shows fenced code in the statement as a code block, not as backticks', async () => {
    api({ get: { ...asking, coding: { ...codingView, problem: { ...codingView.problem!, statement: 'Find them.\n\n```\nf([1, 2]) -> 3\n```\n\nThen make it fast.' } } } });
    open();
    const problem = await screen.findByRole('region', { name: 'Problem' });
    expect(within(problem).getByText('f([1, 2]) -> 3').tagName).toBe('PRE');
    expect(within(problem).getByText('Then make it fast.')).toBeInTheDocument();
    expect(problem).not.toHaveTextContent('```');
  });
});

describe('the one-window workspace (036)', () => {
  it('docks the interviewer under the problem with one answer input, and opens the transcript tab', async () => {
    api();
    const { user } = open();
    const dock = await screen.findByRole('region', { name: 'Interviewer' });
    expect(within(dock).getByText(q1.text)).toBeInTheDocument();
    expect(within(dock).getByRole('group', { name: 'Answer by' })).toBeInTheDocument();
    expect(within(dock).getAllByRole('textbox')).toHaveLength(1);
    await user.click(within(dock).getByRole('button', { name: 'Transcript' }));
    expect(screen.getByRole('tab', { name: 'Transcript' })).toHaveAttribute('aria-selected', 'true');
  });

  it('resizes the panes with the keyboard and resets on double-click, keeping the sizes', async () => {
    localStorage.clear();
    api();
    const { user } = open();
    const bar = await screen.findByRole('separator', { name: 'Resize problem and code' });
    expect(bar).toHaveAttribute('aria-valuenow', '38');
    bar.focus();
    await user.keyboard('{ArrowRight}');
    expect(bar).toHaveAttribute('aria-valuenow', '43');
    await user.keyboard('{End}');
    expect(bar).toHaveAttribute('aria-valuenow', '60');
    expect(JSON.parse(localStorage.getItem('interview-prep.workspace.round')!)).toMatchObject({ problem: 60 });
    await user.dblClick(bar);
    expect(bar).toHaveAttribute('aria-valuenow', '38');
    const consoleBar = screen.getByRole('separator', { name: 'Resize code and test results' });
    consoleBar.focus();
    await user.keyboard('{Home}');
    expect(consoleBar).toHaveAttribute('aria-valuenow', '15');
  });

  it('folds the console to its summary line with Hide', async () => {
    api();
    const { user } = open();
    const results = await screen.findByRole('region', { name: 'Test results' });
    await user.click(within(results).getByRole('button', { name: 'Hide' }));
    expect(within(results).getByRole('status')).toHaveTextContent('Not run yet');
    expect(within(results).getByRole('button', { name: 'Show' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('separator', { name: 'Resize code and test results' })).toBeNull();
  });

  it('runs with Ctrl+Enter and submits with Ctrl+Shift+Enter from the editor, and ? lists the shortcuts', async () => {
    const ran: Call[] = [];
    api({ other: (call) => (call.url.endsWith('/run') ? (ran.push(call), { body: { result: passingRun, session: { ...asking, coding: { ...codingView, lastRun: passingRun } } } }) : undefined) });
    const { user } = open();
    const editor = await screen.findByRole('textbox', { name: 'Code editor, Python' });
    editor.focus();
    await user.keyboard('{Control>}{Enter}{/Control}');
    await waitFor(() => expect(ran).toHaveLength(1));
    expect(ran[0]?.body).toMatchObject({ mode: 'run' });
    await screen.findByText('Run: 1 of 1 examples passed');
    await user.keyboard('{Control>}{Shift>}{Enter}{/Shift}{/Control}');
    await waitFor(() => expect(ran).toHaveLength(2));
    expect(ran[1]?.body).toMatchObject({ mode: 'submit' });
    screen.getByRole('button', { name: 'Keyboard shortcuts' }).focus();
    await user.keyboard('?');
    const dialog = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
    expect(within(dialog).getByText('Ctrl+Shift+M')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('leaves Ctrl+Enter in the typed answer to the answer box, without running the tests', async () => {
    const ran: Call[] = [];
    api({ other: (call) => (call.url.endsWith('/run') ? (ran.push(call), { body: { result: passingRun, session: asking } }) : undefined) });
    const { user } = open();
    await screen.findByRole('textbox', { name: 'Code editor, Python' });
    const answer = within(await screen.findByRole('region', { name: 'Interviewer' })).getByRole('textbox');
    await user.click(answer);
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(ran).toHaveLength(0);
  });

  it('moves between the panes with F6 and Shift+F6', async () => {
    api();
    const { user } = open();
    await screen.findByRole('textbox', { name: 'Code editor, Python' });
    screen.getByRole('button', { name: 'Keyboard shortcuts' }).focus();
    await user.keyboard('{F6}');
    expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Problem' }));
    await user.keyboard('{F6}');
    expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Interviewer' }));
    await user.keyboard('{F6}');
    expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Code' }));
    await user.keyboard('{Shift>}{F6}{/Shift}');
    expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Interviewer' }));
  });

  it('changes the phase from the phase menu', async () => {
    const { calls } = api({ other: (call) => (call.url.endsWith('/phase') ? { body: asking } : undefined) });
    const { user } = open();
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Phase' }), 'approach');
    await waitFor(() => expect(calls.find((c) => c.url.endsWith('/phase'))?.body).toEqual({ phase: 'approach' }));
  });
});
