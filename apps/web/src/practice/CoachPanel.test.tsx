import type { CoachHint, SessionView } from '@interview-prep/shared';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CoachPanel } from './CoachPanel.tsx';
import { sessionView } from './fixtures.ts';
import { stubApi } from './testing.tsx';

afterEach(() => vi.unstubAllGlobals());

const q1 = { speaker: 'interviewer', kind: 'question', question: 1, text: 'Tell me about a conflict.' } as const;
const asking = sessionView({ phase: 'answer', questionNumber: 1, transcript: [q1] });
const hint = (over: Partial<CoachHint> = {}): CoachHint => ({ question: 1, atMs: 65_000, text: 'Say what changed, with a number.', story: { slug: 'launch', title: 'Launch slip' }, auto: false, ...over });

function show(view: SessionView, props: { draft?: string; waiting?: boolean } = {}) {
  return render(<CoachPanel view={view} draft={props.draft ?? ''} waiting={props.waiting ?? false} />);
}

const ask = () => screen.getByRole('button', { name: /Ask the coach for a hint/ });

describe('the Coach panel (029)', () => {
  it('asks for a hint with the draft and shows it', async () => {
    const given = { ...asking, coachHints: [hint()] };
    const { calls } = stubApi((call) => (call.url.endsWith('/coach-hints') ? { body: { hint: hint(), session: given } } : undefined));
    const { rerender } = show(asking, { draft: 'We disagreed about the date' });

    await userEvent.click(ask());

    expect(await screen.findByText('Say what changed, with a number.', { selector: 'p' })).toBeInTheDocument();
    rerender(<CoachPanel view={given} draft="" waiting={false} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(calls.find((c) => c.url.endsWith('/coach-hints'))?.body).toEqual({ draft: 'We disagreed about the date' });
  });

  it('shows the hints with the question, the time and the suggested story, newest first', () => {
    show({ ...asking, coachHints: [hint({ text: 'First.' }), hint({ text: 'Second.', story: null, atMs: 90_000, auto: true })] });

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Question 1 · 1:30 · Offered automatically');
    expect(items[0]).toHaveTextContent('Second.');
    expect(items[1]).toHaveTextContent('Your story bank suggests: Launch slip');
    expect(screen.getByText('Hints are noted in the feedback report.')).toBeInTheDocument();
    expect(screen.getByText(/A hint sends the question, your answers so far, your draft and your stories/)).toBeInTheDocument();
  });

  it('shows a failure and keeps the button available', async () => {
    stubApi((call) => (call.url.endsWith('/coach-hints') ? { status: 502, body: { error: { code: 'ai_failed', message: 'The coach could not give a hint: the usage limit was reached.' } } } : undefined));
    show(asking);

    await userEvent.click(ask());

    expect(await screen.findByRole('alert')).toHaveTextContent('usage limit');
    expect(ask()).toBeEnabled();
  });

  it('disables the button with the reason during small talk, while paused, while the interviewer replies and after the end', () => {
    const cases: [SessionView, boolean, RegExp][] = [
      [sessionView({ phase: 'answer', questionNumber: 0, setup: { ...sessionView().setup, smallTalk: true } }), false, /Hints start with question 1/],
      [{ ...asking, paused: true }, false, /Paused/],
      [asking, true, /Wait for the interviewer/],
      [{ ...asking, status: 'completed', phase: 'done' }, false, /ended/],
    ];
    for (const [view, waiting, reason] of cases) {
      const { unmount } = show(view, { waiting });
      expect(ask()).toBeDisabled();
      expect(screen.getByText(reason)).toBeInTheDocument();
      unmount();
    }
  });

  it('says no more hints after three for the question', () => {
    show({ ...asking, coachHints: [hint(), hint(), hint()] });
    expect(screen.getByRole('button', { name: 'No more hints for this question' })).toBeDisabled();
  });
});

describe('live coach hints (029)', () => {
  const live = { ...asking, setup: { ...asking.setup, feedback: 'hints' as const } };

  it('asks for a hint by itself once when a question is asked', async () => {
    const { calls } = stubApi((call) => (call.url.endsWith('/coach-hints') ? { body: { hint: hint({ auto: true }), session: { ...live, coachHints: [hint({ auto: true })] } } } : undefined));
    const { rerender } = show(live);

    expect(await screen.findByText(/Offered automatically/)).toBeInTheDocument();
    rerender(<CoachPanel view={live} draft="" waiting={false} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /Ask the coach/ })).toBeEnabled());
    expect(calls.filter((c) => c.url.endsWith('/coach-hints')).map((c) => c.body)).toEqual([{ auto: true }]);
  });

  it('does not ask by itself when the question already has its hint, during small talk, or without the timing', () => {
    const { calls } = stubApi(() => undefined);
    show({ ...live, coachHints: [hint({ auto: true })] }).unmount();
    show({ ...live, questionNumber: 0, transcript: [] }).unmount();
    show(asking).unmount();
    expect(calls.filter((c) => c.url.endsWith('/coach-hints'))).toEqual([]);
  });
});
