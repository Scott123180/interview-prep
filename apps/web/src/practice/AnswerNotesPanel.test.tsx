import type { AnswerNote, SessionView } from '@interview-prep/shared';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnswerNotesPanel } from './AnswerNotesPanel.tsx';
import { sessionView } from './fixtures.ts';
import { stubApi } from './testing.tsx';

afterEach(() => vi.unstubAllGlobals());

const base = sessionView({ phase: 'answer', questionNumber: 2, setup: { ...sessionView().setup, feedback: 'after-each', smallTalk: true } });
const transcript: SessionView['transcript'] = [
  { speaker: 'interviewer', kind: 'small-talk', question: 0, text: 'Hi!' },
  { speaker: 'you', kind: 'answer', question: 0, text: 'Hello.' },
  { speaker: 'interviewer', kind: 'question', question: 1, text: 'Q1?' },
  { speaker: 'you', kind: 'answer', question: 1, text: 'A1' },
  { speaker: 'interviewer', kind: 'question', question: 2, text: 'Q2?' },
];
const view = { ...base, transcript };
const note = (over: Partial<AnswerNote> = {}): AnswerNote => ({ answer: 2, question: 1, score: 3, text: 'Clear situation; add the result.', ...over });

const noteUrl = (url: string) => url.endsWith('/answer-notes');

describe('the Answer notes panel (029)', () => {
  it('asks once for a note on each interview answer without one, never for small talk, and shows it', async () => {
    const { calls } = stubApi((call) => (noteUrl(call.url) ? { body: { note: note(), session: { ...view, answerNotes: [note()] } } } : undefined));
    const { rerender } = render(<AnswerNotesPanel view={view} />);

    expect(await screen.findByText('Clear situation; add the result.')).toBeInTheDocument();
    expect(screen.getByText('Question 1 · 3/5')).toBeInTheDocument();
    rerender(<AnswerNotesPanel view={{ ...view }} />);
    expect(calls.filter((c) => noteUrl(c.url)).map((c) => c.body)).toEqual([{ answer: 2 }]);
  });

  it('shows the waiting line while a note is graded', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    stubApi((call) => (noteUrl(call.url) ? { body: { note: note(), session: view }, gate } : undefined));
    render(<AnswerNotesPanel view={view} />);

    expect(await screen.findByText('Grading answer 2…')).toBeInTheDocument();
    release();
    await waitFor(() => expect(screen.queryByText('Grading answer 2…')).toBeNull());
  });

  it('lists saved notes newest first and asks for none', () => {
    const { calls } = stubApi(() => undefined);
    render(<AnswerNotesPanel view={{ ...view, transcript: [...transcript, { speaker: 'you', kind: 'answer', question: 2, text: 'A2' }], answerNotes: [note(), note({ answer: 3, question: 2, score: 5, text: 'Great.' })] }} />);

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Question 2 · 5/5');
    expect(items[1]).toHaveTextContent('Question 1 · 3/5');
    expect(calls.filter((c) => noteUrl(c.url))).toEqual([]);
  });

  it('asks for nothing once the interview has ended', () => {
    const { calls } = stubApi(() => undefined);
    render(<AnswerNotesPanel view={{ ...view, status: 'completed', phase: 'done' }} />);
    expect(calls.filter((c) => noteUrl(c.url))).toEqual([]);
  });

  it('shows a failure with Try again, which asks again', async () => {
    let fail = true;
    const { calls } = stubApi((call) => {
      if (!noteUrl(call.url)) return undefined;
      return fail ? { status: 502, body: { error: { code: 'ai_failed', message: 'The note could not be written: timed out.' } } } : { body: { note: note(), session: view } };
    });
    render(<AnswerNotesPanel view={view} />);

    expect(await screen.findByText(/timed out/)).toBeInTheDocument();
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again: note on answer 2' }));

    expect(await screen.findByText('Clear situation; add the result.')).toBeInTheDocument();
    expect(calls.filter((c) => noteUrl(c.url))).toHaveLength(2);
  });
});
