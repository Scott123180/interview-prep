import { type AiSettingsView, type AiTestResult, CLAUDE_MODELS, DEFAULT_JOB_SETTINGS, JOB_LABELS, AI_JOBS, type ProviderStatus } from '@interview-prep/shared';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AiSection } from './AiSection.tsx';

const provider = (id: ProviderStatus['provider'], overrides: Partial<ProviderStatus> = {}): ProviderStatus => ({
  provider: id, installed: true, version: '1.0.0', signedIn: true, problem: null, message: 'Signed in · 1.0.0', checkedAt: 'now',
  models: id === 'antigravity' ? [{ id: 'gemini-4-hydrogen', label: 'Gemini Hydrogen', efforts: ['low', 'medium', 'high', 'xhigh'] }] : null,
  ...overrides,
});

function viewWith(overrides: Partial<AiSettingsView> = {}, settings = DEFAULT_JOB_SETTINGS): AiSettingsView {
  return {
    testMode: false,
    providers: [provider('claude'), provider('antigravity')],
    jobs: AI_JOBS.map((job) => ({ job, label: JOB_LABELS[job], setting: settings[job], defaultSetting: DEFAULT_JOB_SETTINGS[job], webTools: job === 'research', status: { state: 'ready', message: 'ready' } })),
    claudeModels: [...CLAUDE_MODELS],
    personalFile: '/home/me/.config/interview-prep/ai.yaml',
    defaultsFile: '/repo/config/ai.yaml',
    configErrors: [],
    ...overrides,
  };
}

type Handler = (url: string, init?: RequestInit) => unknown | Promise<unknown>;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function stubFetch(handler: Handler) {
  const calls: Array<{ url: string; method: string; body: unknown }> = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, method: init?.method ?? 'GET', body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const reply = await handler(url, init);
    return reply instanceof Response ? reply : json(reply);
  }));
  return calls;
}

const testResult = (job: AiTestResult['job'], ok = true): AiTestResult =>
  ok ? { job, ok, failure: null, message: 'Works.', durationMs: 1234 } : { job, ok, failure: 'usage_limit', message: "You've reached your usage limit on the Claude Code CLI.", durationMs: 50 };

async function renderLoaded(handler: Handler = () => viewWith()) {
  const calls = stubFetch(handler);
  const user = userEvent.setup();
  render(<AiSection />);
  await screen.findByRole('table');
  return { calls, user };
}

describe('AiSection', () => {
  it('shows the CLI lines, one row per job with its settings, and the speech rows', async () => {
    await renderLoaded(() => viewWith({ providers: [provider('claude', { message: 'Signed in · 2.1.353' }), provider('antigravity', { installed: false, problem: 'not_installed', message: 'Not installed.', models: null })] }));
    const region = screen.getByRole('region', { name: 'AI, per job' });
    expect(within(region).getByText('Claude Code CLI:').parentElement).toHaveTextContent('Signed in · 2.1.353');
    expect(within(region).getByText('Antigravity CLI (Gemini):').parentElement).toHaveTextContent('Not installed.');
    expect(screen.getByRole('combobox', { name: 'Grader model' })).toHaveDisplayValue('Opus 5.5');
    expect(screen.getByRole('combobox', { name: 'Grader effort' })).toHaveValue('high');
    expect(screen.getByRole('combobox', { name: 'Interviewer effort' })).toHaveValue('low');
    expect(screen.getByRole('row', { name: /Company research/ })).toHaveTextContent('web tools');
    const speech = screen.getByRole('row', { name: /Speech to text/ });
    expect(within(speech).getByRole('link', { name: 'see Speech to text below' })).toHaveAttribute('href', '#speech-title');
    const voices = screen.getByRole('row', { name: /Voices/ });
    expect(within(voices).getByRole('link', { name: 'see Voices below' })).toHaveAttribute('href', '#voices-title');
    expect(voices).toHaveTextContent('Piper');
  });

  it('keeps table semantics and labels every cell for the stacked layout on narrow screens (025)', async () => {
    await renderLoaded();
    const table = screen.getByRole('table', { name: 'AI provider, model and effort per job' });
    expect(table).toHaveAttribute('role', 'table');
    const row = within(table).getByRole('row', { name: /Grader/ });
    expect(row).toHaveAttribute('role', 'row');
    expect(within(row).getByRole('rowheader')).toHaveTextContent('Grader');
    expect([...row.querySelectorAll('[role="cell"]')].map((c) => c.getAttribute('data-label'))).toEqual(['Provider', 'Model', 'Effort', 'Status', 'Test']);
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Job', 'Provider', 'Model', 'Effort', 'Status', 'Test']);
  });

  it('states what leaves the machine and that there is no silent fallback', async () => {
    await renderLoaded();
    expect(screen.getByText(/Audio never leaves this computer/)).toHaveTextContent('never switches provider on its own');
  });

  it('shows the test-mode notice and where settings are stored', async () => {
    await renderLoaded(() => viewWith({ testMode: true }));
    expect(screen.getByText('Test mode: AI calls use the fake provider.')).toBeInTheDocument();
    expect(screen.getByText('/home/me/.config/interview-prep/ai.yaml')).toBeInTheDocument();
  });

  it('warns about a settings file problem, naming file and field', async () => {
    await renderLoaded(() => viewWith({ configErrors: [{ file: '/p/ai.yaml', field: 'jobs.grader.effort', message: 'Invalid option.' }] }));
    expect(screen.getByText(/has a problem in "jobs.grader.effort"/)).toHaveTextContent('/p/ai.yaml');
  });

  it('shows a row that is not ready with its reason', async () => {
    const view = viewWith();
    view.jobs[2] = { ...view.jobs[2]!, status: { state: 'not_signed_in', message: 'Not signed in. Run `claude`.' } };
    await renderLoaded(() => view);
    expect(screen.getByRole('row', { name: /Grader/ })).toHaveTextContent('Not signed in');
  });

  it('refreshes the CLI status on demand and announces it', async () => {
    const { calls, user } = await renderLoaded();
    await user.click(screen.getByRole('button', { name: 'Refresh status' }));
    expect(await screen.findByText('Status refreshed.')).toBe(screen.getByRole('status'));
    expect(calls.at(-1)).toMatchObject({ url: '/api/settings/ai/refresh', method: 'POST' });
  });

  it('says the server is not responding when the view cannot load', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))));
    render(<AiSection />);
    expect(await screen.findByText(/The app server is not responding/)).toBeInTheDocument();
  });
});

describe('AiSection saving', () => {
  it('saves a model change at once with the full setting and announces it', async () => {
    const saved = viewWith({}, { ...DEFAULT_JOB_SETTINGS, grader: { provider: 'claude', model: 'claude-sonnet-5-5', effort: 'high' } });
    const { calls, user } = await renderLoaded((_url, init) => (init?.method === 'PUT' ? saved : viewWith()));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Grader model' }), 'Sonnet 5.5');
    expect(await screen.findByText('Saved: Grader uses Claude · Sonnet 5.5 · effort high.')).toBeInTheDocument();
    expect(calls.at(-1)).toEqual({ url: '/api/settings/ai/jobs/grader', method: 'PUT', body: { provider: 'claude', model: 'claude-sonnet-5-5', effort: 'high' } });
    expect(screen.getByRole('combobox', { name: 'Grader model' })).toHaveDisplayValue('Sonnet 5.5');
  });

  it('switching to Gemini lists its models and efforts', async () => {
    const gemini = { provider: 'antigravity' as const, model: 'gemini-4-hydrogen', effort: 'low' as const };
    const { calls, user } = await renderLoaded((_url, init) => (init?.method === 'PUT' ? viewWith({}, { ...DEFAULT_JOB_SETTINGS, interviewer: gemini }) : viewWith()));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Interviewer provider' }), 'antigravity');
    expect(calls.at(-1)?.body).toEqual(gemini);
    await screen.findByText(/Saved: Interviewer uses Gemini \(agy\)/);
    const model = screen.getByRole('combobox', { name: 'Interviewer model' });
    expect(within(model).getAllByRole('option').map((o) => o.textContent)).toEqual(['Gemini Hydrogen']);
    const effort = screen.getByRole('combobox', { name: 'Interviewer effort' });
    expect(within(effort).getAllByRole('option').map((o) => o.textContent)).toEqual(['low', 'medium', 'high', 'xhigh']);
  });

  it('keeps Gemini disabled for research with the reason beside the list', async () => {
    await renderLoaded();
    const option = within(screen.getByRole('combobox', { name: 'Company research provider' })).getByRole('option', { name: /Gemini/ });
    expect(option).toBeDisabled();
    expect(option).toHaveTextContent(/^Gemini \(agy\)$/);
    expect(screen.getByRole('combobox', { name: 'Company research provider' })).toHaveAccessibleDescription('Research runs on Claude only.');
  });

  it('puts the row back and shows the error when a save fails', async () => {
    const message = 'Fix or delete /p/ai.yaml first.';
    const { user } = await renderLoaded((_url, init) => (init?.method === 'PUT' ? json({ error: { code: 'config_invalid', message } }, 409) : viewWith()));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Grader model' }), 'Haiku 5.5');
    expect(await screen.findByText(message)).toBe(screen.getByRole('status'));
    expect(screen.getByRole('combobox', { name: 'Grader model' })).toHaveDisplayValue('Opus 5.5');
  });
});

describe('AiSection testing', () => {
  it('says what a test sends and what it costs, and names each button for what it tests (025)', async () => {
    await renderLoaded();
    expect(screen.getByText(/Test model sends one short prompt to the job's provider and model at its effort/)).toHaveTextContent('uses a little of that CLI');
    const button = screen.getByRole('button', { name: 'Test model for Grader' });
    expect(button).toHaveTextContent(/^Test model$/);
    expect(screen.getByRole('button', { name: 'Test all models' })).toBeInTheDocument();
  });

  it('tests one job: Testing…, then says what passed and how long it took', async () => {
    let finish: (r: Response) => void = () => undefined;
    const { user } = await renderLoaded((url) => (url.endsWith('/test') ? new Promise<Response>((r) => (finish = r)) : viewWith()));
    await user.click(screen.getByRole('button', { name: 'Test model for Grader' }));
    const row = screen.getByRole('row', { name: /Grader/ });
    expect(row).toHaveTextContent('Testing…');
    expect(screen.getByRole('button', { name: 'Test model for Grader' })).toBeDisabled();
    finish(json(testResult('grader')));
    expect(await within(row).findByText('Passed: Claude · Opus 5.5 answered in 1.2 s')).toBeInTheDocument();
  });

  it('drops a test answer that arrives after the row was changed', async () => {
    let finish: (r: Response) => void = () => undefined;
    const saved = viewWith({}, { ...DEFAULT_JOB_SETTINGS, grader: { provider: 'claude', model: 'claude-haiku-5-5', effort: 'high' } });
    const { user } = await renderLoaded((url, init) => {
      if (url.endsWith('/test')) return new Promise<Response>((r) => (finish = r));
      return init?.method === 'PUT' ? saved : viewWith();
    });
    await user.click(screen.getByRole('button', { name: 'Test model for Grader' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Grader model' }), 'Haiku 5.5');
    await screen.findByText(/Saved: Grader uses/);
    finish(json(testResult('grader', false)));
    await new Promise((r) => setTimeout(r, 20));
    expect(within(screen.getByRole('row', { name: /Grader/ })).queryByText(/usage limit/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Test model for Grader' })).toBeEnabled();
  });

  it('shows a failed test with its plain message', async () => {
    const { user } = await renderLoaded((url) => (url.endsWith('/test') ? testResult('grader', false) : viewWith()));
    await user.click(screen.getByRole('button', { name: 'Test model for Grader' }));
    expect(await within(screen.getByRole('row', { name: /Grader/ })).findByText("Failed: You've reached your usage limit on the Claude Code CLI.")).toBeInTheDocument();
  });

  it('tests every job one at a time and announces the summary', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const { calls, user } = await renderLoaded(async (url) => {
      if (!url.endsWith('/test')) return viewWith();
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await Promise.resolve();
      inFlight -= 1;
      const job = url.split('/').at(-2) as AiTestResult['job'];
      return testResult(job, job !== 'planner');
    });
    await user.click(screen.getByRole('button', { name: 'Test all models' }));
    expect(await screen.findByText('Tested 7 jobs: 6 passed, 1 failed.')).toBeInTheDocument();
    expect(calls.filter((c) => c.url.endsWith('/test')).map((c) => c.url.split('/').at(-2))).toEqual([...AI_JOBS]);
    expect(maxInFlight).toBe(1);
    expect(screen.getByRole('button', { name: 'Test all models' })).toBeEnabled();
  });
});

describe('AiSection restore defaults (025)', () => {
  const changed = { ...DEFAULT_JOB_SETTINGS, grader: { provider: 'claude' as const, model: 'claude-sonnet-5-5', effort: 'high' as const } };

  it('says every job uses the defaults when none was changed', async () => {
    await renderLoaded();
    expect(screen.getByText('Every job uses the defaults.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Restore defaults' })).toBeNull();
  });

  it('lists the changed jobs, restores them on confirm and announces it', async () => {
    const { calls, user } = await renderLoaded((url) => (url.endsWith('/restore-defaults') ? viewWith() : viewWith({}, changed)));
    await user.click(screen.getByRole('button', { name: 'Restore defaults' }));
    const confirm = screen.getByRole('group', { name: 'Restore defaults?' });
    expect(within(confirm).getByRole('listitem')).toHaveTextContent('Grader: Claude · Sonnet 5.5 · effort high → Claude · Opus 5.5 · effort high');
    await user.click(within(confirm).getByRole('button', { name: 'Restore defaults' }));
    expect(await screen.findByText('Defaults restored: Grader.')).toBe(screen.getByRole('status'));
    expect(calls.at(-1)).toMatchObject({ url: '/api/settings/ai/restore-defaults', method: 'POST' });
    expect(screen.getByRole('combobox', { name: 'Grader model' })).toHaveDisplayValue('Opus 5.5');
  });
});
