import { screen, within } from '@testing-library/react';
import type { FeedbackView, GradeEvent } from '@interview-prep/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type Call, type Reply, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { FeedbackScreen } from './FeedbackScreen.tsx';
import { feedbackView, ready, report } from './fixtures.ts';

afterEach(() => vi.unstubAllGlobals());

const URL = '/api/sessions/s-1/feedback';
const step = (s: 'preparing' | 'grading' | 'checking' | 'saving' | 'retrying'): GradeEvent => ({ type: 'step', step: s });
const done = (feedback: FeedbackView = ready()): GradeEvent => ({ type: 'done', feedback });

/** GETs answer `view` (or each view in turn, repeating the last); POSTs answer `posts` in turn. */
function api(view: FeedbackView | FeedbackView[], posts: Reply[] = []) {
  const views = Array.isArray(view) ? [...view] : [view];
  const queue = [...posts];
  const get = () => (views.length > 1 ? views.shift() : views[0]);
  return stubFetch((call) => (call.method === 'GET' && call.url === URL ? { body: get() } : call.method === 'POST' && call.url === URL ? queue.shift() : undefined));
}
const posts = (calls: Call[]) => calls.filter((c) => c.method === 'POST');

function open(fromLiveScreen = false) {
  return renderRoute(fromLiveScreen ? { pathname: '/feedback/s-1', state: { grade: true } } : '/feedback/s-1', '/feedback/:id', <FeedbackScreen />);
}

describe('Feedback screen: grading', () => {
  it('grades on arrival from the live screen, showing each step, then the report', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const calls = api(feedbackView(), [{ lines: [step('preparing'), step('grading'), step('checking'), step('saving'), done()], gate }]);
    open(true);

    expect(await screen.findByRole('status')).toHaveTextContent('Step 1 of 4: Preparing the transcript');
    expect(screen.getByRole('progressbar', { name: 'Grading progress' })).toBeInTheDocument();
    release();

    expect(await screen.findByRole('heading', { name: 'Hiring signal' })).toBeInTheDocument();
    expect(posts(calls)).toEqual([{ method: 'POST', url: URL, body: {} }]);
  });

  it('offers Grade this session for a session link without a report, and grades only when pressed', async () => {
    const calls = api(feedbackView(), [{ lines: [step('preparing'), done()] }]);
    const { user } = open();

    const button = await screen.findByRole('button', { name: 'Grade this session' });
    expect(screen.getByText(/Grades with claude-opus-5-5 \(claude, high effort\) against the Behavioral \(engineering managers\) rubric/)).toBeInTheDocument();
    expect(screen.getByText(/your scratchpad is not/)).toBeInTheDocument();
    expect(posts(calls)).toEqual([]);
    await user.click(button);

    expect(await screen.findByRole('heading', { name: 'Hiring signal' })).toBeInTheDocument();
    expect(posts(calls)).toHaveLength(1);
  });

  it('joins a grade that is already running when the page is reloaded', async () => {
    const calls = api(feedbackView({ state: 'grading', step: 'grading' }), [{ lines: [step('grading'), done()] }]);
    open();

    expect(await screen.findByRole('heading', { name: 'Hiring signal' })).toBeInTheDocument();
    expect(posts(calls)).toHaveLength(1);
  });

  it('shows the report when the grade it joins finished just before, instead of an error', async () => {
    const refused = { status: 409, body: { error: { code: 'report_exists', message: 'This session already has a report.' } } };
    api([feedbackView({ state: 'grading', step: 'saving' }), ready()], [refused]);
    open();

    expect(await screen.findByRole('heading', { name: 'Hiring signal' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('reloads the view when the grading stream ends without a last event', async () => {
    api([feedbackView(), ready()], [{ lines: [step('preparing')] }]);
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Grade this session' }));

    expect(await screen.findByRole('heading', { name: 'Hiring signal' })).toBeInTheDocument();
  });

  it('says why a session cannot be graded, without a grade button', async () => {
    api(feedbackView({ blocked: 'Nothing to grade: no question was answered in this session.' }));
    open(true);

    expect(await screen.findByText('Nothing to grade: no question was answered in this session.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Grade this session' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Back to Practice' })).toHaveAttribute('href', '/practice');
  });

  it('shows a grading failure with its message and Try again', async () => {
    const failure = { kind: 'usage_limit' as const, message: "You've reached your usage limit on the Claude Code CLI." };
    const calls = api(feedbackView(), [{ lines: [step('preparing'), { type: 'failure', failure, feedback: feedbackView({ failure }) }] }, { lines: [step('preparing'), done()] }]);
    const { user } = open(true);

    expect(await screen.findByRole('alert')).toHaveTextContent("You've reached your usage limit");
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Hiring signal' })).toBeInTheDocument();
    expect(posts(calls)).toHaveLength(2);
  });
});

describe('Feedback screen: unusable answers (026, D-442)', () => {
  it('says when it asks the grader again', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    api(feedbackView(), [{ lines: [step('retrying'), done()], gate }]);
    open(true);

    expect(await screen.findByText("Step 2 of 4: Asking again: the first answer couldn't be used")).toBeInTheDocument();
    release();
  });

  it('shows the technical detail of a failure in a closed disclosure', async () => {
    const failure = { kind: 'invalid_output' as const, message: "The Claude Code CLI sent an answer the app couldn't use.", detail: 'No structured output; the model wrote: "I tried again"' };
    api(feedbackView({ failure }));
    open();

    const alert = await screen.findByRole('alert');
    const summary = within(alert).getByText('Technical detail');
    expect(summary.closest('details')).not.toHaveAttribute('open');
    expect(within(alert).getByText('No structured output; the model wrote: "I tried again"')).toBeInTheDocument();
  });
});

describe('Feedback screen: the report', () => {
  it('shows the session facts, the AI-inferred label, the signal, rubric scores and next steps', async () => {
    api(ready());
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Behavioral mock — Dec 21' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'About this session' })).toHaveTextContent('Hiring manager');
    expect(screen.getByText(/AI-inferred · Rubric: Behavioral \(engineering managers\) · Graded by claude-opus-5-5 \(claude, high effort\)/)).toBeInTheDocument();
    const scale = screen.getByRole('list', { name: 'Hiring signal scale' });
    expect(within(scale).getAllByRole('listitem')).toHaveLength(6);
    expect(within(scale).getByText('Lean hire').closest('li')).toHaveAttribute('aria-current', 'true');
    expect(screen.getByText('Lean hire at Senior EM')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Structure (STAR): 4 out of 5' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Next steps' })).toHaveTextContent('Close every story with a number.');
    expect(screen.getByRole('link', { name: 'Debrief with coach' })).toHaveAttribute('href', expect.stringMatching(/^\/coach\?mode=debrief&session=/));
    expect(screen.getByText('/lib/sessions/s-1/feedback.md')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Listen to feedback' })).toBeInTheDocument();
  });

  it("names the company values a role session was graded with (018)", async () => {
    api(ready({ report: report({ values: { company: 'Northwind Robotics', names: ['Safety first', 'Own the outcome'] } }) }));
    open();
    expect(await screen.findByText("Graded with Northwind Robotics's values: Safety first · Own the outcome")).toBeInTheDocument();
  });

  it('shows no values line for a general session', async () => {
    api(ready());
    open();
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByText(/Graded with/)).not.toBeInTheDocument();
  });

  it('opens weak answers and makes Retry on the weakest the primary action', async () => {
    api(ready());
    open();

    expect(await screen.findByRole('group', { name: /Q1 · Managing an underperformer/ })).toHaveAttribute('open');
    expect(screen.getByRole('group', { name: /Q2 · Hiring fast/ })).not.toHaveAttribute('open');
    expect(screen.getAllByRole('link', { name: 'Retry this question' })[0]).toHaveClass('button-primary');
  });

  it('asks before grading again; Cancel keeps the report, Replace grades with replace', async () => {
    const calls = api(ready(), [{ lines: [step('preparing'), done()] }]);
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Grade again' }));
    expect(screen.getByText('Replace the current report? This grades the session again.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(posts(calls)).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Grade again' }));
    await user.click(screen.getByRole('button', { name: 'Replace' }));

    expect(await screen.findByRole('heading', { name: 'Hiring signal' })).toBeInTheDocument();
    expect(posts(calls)[0]?.body).toEqual({ replace: true });
  });

  it('names the file and field of a broken report and offers Grade again', async () => {
    api(feedbackView({ state: 'invalid', issue: { file: '/lib/sessions/s-1/feedback.md', field: 'signal', message: 'Invalid option' } }));
    open();

    expect(await screen.findByRole('alert')).toHaveTextContent('/lib/sessions/s-1/feedback.md: signal: Invalid option');
    expect(screen.getByRole('button', { name: 'Grade again' })).toHaveClass('button-primary');
  });

  it('says when the session cannot be found', async () => {
    stubFetch(() => undefined);
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Session not found' })).toBeInTheDocument();
  });
});

describe('Feedback screen: system design round (020)', () => {
  const design = {
    phases: [
      { id: 'requirements', name: 'Requirements', budget: 300, used: 302, reached: true, comment: 'Clear scope.' },
      { id: 'deep-dive', name: 'Deep dive', budget: 600, used: 0, reached: false, comment: '' },
    ],
    comments: ['The cache has no eviction policy.'],
  };

  it('shows the phase review and the diagram comments', async () => {
    api(ready({ report: report({ design }) }));
    open();
    const phases = await screen.findByRole('region', { name: 'Phase review' });
    expect(within(phases).getByRole('row', { name: 'Requirements 5:02 / 5:00 Clear scope.' })).toBeInTheDocument();
    expect(within(phases).getByRole('row', { name: 'Deep dive Not reached' })).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Diagram comments' })).getByText('The cache has no eviction policy.')).toBeInTheDocument();
  });

  it('hides the diagram comments when there are none, and shows no design block for other sessions', async () => {
    api(ready({ report: report({ design: { ...design, comments: [] } }) }));
    open();
    expect(await screen.findByRole('region', { name: 'Phase review' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Diagram comments' })).toBeNull();
  });

  it('says the diagram and notes are sent with the answers', async () => {
    const base = feedbackView();
    api(feedbackView({ session: { ...base.session, design: { phase: 'requirements', phases: [], suggested: null, diagram: '', notes: '' } } }));
    open();
    expect(await screen.findByText('Your answers, final diagram and notes are sent to claude.')).toBeInTheDocument();
  });
});

describe('Feedback screen: coding round (021)', () => {
  const coding = {
    language: 'python' as const,
    tests: { status: 'completed', passed: 2, total: 2, hidden: { passed: 5, total: 6 } },
    hints: [{ rung: 1, at: 95, text: 'Use a map from amount to index.' }],
    cap: 4,
    complexity: 'Stated O(n) time and space, correctly.',
    comments: [{ line: 2, comment: 'Name this map by what it holds.' }],
    phases: [{ id: 'clarify', name: 'Clarify', budget: 300, used: 200, reached: true, comment: 'Asked about duplicates.' }],
  };
  const withCode = (view: FeedbackView): FeedbackView => ({ ...view, session: { ...view.session, coding: { problem: null, language: 'python', code: { python: 'def f(p, r):\n    seen = {}\n    return []\n' }, phase: 'wrap-up', phases: [], suggested: null, hints: [], nudges: [], lastRun: null, final: null, running: false, silenceMs: 60_000 } } });

  it('shows the tests with hidden counts, the hints used with the cap, the complexity, comments under their code line and phases', async () => {
    api(withCode(ready({ report: report({ coding }) })));
    open();
    expect(await screen.findByText('2 of 2 visible tests passed · hidden tests: 5 of 6 passed')).toBeInTheDocument();
    const hints = screen.getByRole('region', { name: 'Hints used' });
    expect(within(hints).getByText('Use a map from amount to index.')).toBeInTheDocument();
    expect(within(hints).getByText('Independence is capped at 4/5 for the hints used.')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Complexity' })).getByText(coding.complexity)).toBeInTheDocument();
    const comments = screen.getByRole('region', { name: 'Code comments' });
    const line2 = within(comments).getAllByRole('listitem')[1]!;
    expect(line2).toHaveTextContent('seen = {}');
    expect(line2).toHaveTextContent('Line 2: Name this map by what it holds.');
    expect(within(screen.getByRole('region', { name: 'Phase review' })).getByText('Asked about duplicates.')).toBeInTheDocument();
  });

  it('says the final code and test results are sent to the grader', async () => {
    api(withCode(feedbackView()));
    open();
    expect(await screen.findByText('Your answers, final code, test results and hints used are sent to claude.')).toBeInTheDocument();
  });
});

describe('Feedback screen: small talk (028)', () => {
  const rated = { rubric: { id: 'small-talk', name: 'Small talk' }, rating: 3.5, dimensions: [{ id: 'warmth', name: 'Warmth and rapport', score: 4, comment: 'Friendly.' }, { id: 'brevity', name: 'Brevity', score: 3, comment: 'A bit long.' }], summary: 'Easy and friendly.', tip: 'Ask something back.' };

  it('shows the small-talk rating, its scores, summary and tip', async () => {
    api(ready({ report: report({ smallTalk: rated }) }));
    open();

    const section = await screen.findByRole('region', { name: 'Small talk' });
    expect(section).toHaveTextContent('Rating 3.5/5');
    expect(within(section).getByRole('img', { name: 'Warmth and rapport: 4 out of 5' })).toBeInTheDocument();
    expect(section).toHaveTextContent('A bit long.');
    expect(section).toHaveTextContent('Easy and friendly.');
    expect(section).toHaveTextContent('Tip: Ask something back.');
    expect(section).toHaveTextContent(/AI-inferred · Rubric: Small talk · not part of the interview score/);
  });

  it('says why the small talk could not be rated', async () => {
    api(ready({ report: report({ smallTalk: { failure: 'The Claude Code CLI did not answer in time. Try again.' } }) }));
    open();

    expect(await screen.findByRole('region', { name: 'Small talk' })).toHaveTextContent('Small talk could not be rated: The Claude Code CLI did not answer in time. Try again. Grade again to try once more.');
  });

  it('has no small-talk section without small talk', async () => {
    api(ready());
    open();

    expect(await screen.findByRole('heading', { name: 'Hiring signal' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Small talk' })).toBeNull();
  });
});

describe('Feedback screen: coach hints (029)', () => {
  it('counts the coach hints used in the session facts', async () => {
    const view = ready();
    const hint = { question: 1, atMs: 1000, text: 'Try your on-call story.', story: null, auto: false };
    api({ ...view, session: { ...view.session, coachHints: [hint, { ...hint, atMs: 2000 }] } });
    open();

    expect(await screen.findByRole('list', { name: 'About this session' })).toHaveTextContent('Coach hints used: 2');
  });
});
