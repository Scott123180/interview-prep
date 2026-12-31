import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ANSWER_1B, report, session } from './fixtures.ts';
import { QuestionReview } from './QuestionReview.tsx';

const [weak, strong] = report().questions as [ReturnType<typeof report>['questions'][number], ReturnType<typeof report>['questions'][number]];

function show(props: Partial<Parameters<typeof QuestionReview>[0]> = {}) {
  render(
    <MemoryRouter>
      <QuestionReview question={weak} session={session()} exists primary {...props} />
    </MemoryRouter>,
  );
}

describe('QuestionReview', () => {
  it('opens a question scored below 4 and shows the answer with labeled highlights', () => {
    show();

    const review = screen.getByRole('group', { name: /Q1 · Managing an underperformer/ });
    expect(review).toHaveAttribute('open');
    expect(within(review).getByText('2/5')).toBeInTheDocument();
    const strongMark = within(review).getByText('we agreed on a 30-day plan with three goals');
    expect(strongMark.tagName).toBe('MARK');
    expect(strongMark).toHaveClass('hl-strong');
    expect(within(review).getByText('So, um, basically,')).toHaveClass('hl-filler');
    expect(within(review).getByText(ANSWER_1B)).toHaveClass('hl-vague');
    expect(within(review).getAllByText('strong', { exact: true }).length).toBeGreaterThan(0);
    expect(within(review).getByText(/Say what changed\./)).toBeInTheDocument();
  });

  it('plays the kept recording of an answer (017)', () => {
    const metrics = { seconds: 90, words: 210, wpm: 140, fillers: { total: 3, counts: { um: 3 } }, pauses: { count: 1, longest: 2.5 } };
    show({ session: session({ delivery: [{ answer: 2, ...metrics, audio: 'audio/answer-2.wav' }] }) });
    const review = screen.getByRole('group', { name: /Q1 · Managing an underperformer/ });
    const players = within(review).getAllByRole('figure', { name: 'Your answer, recorded' });
    expect(players).toHaveLength(1);
    expect(players[0]!.querySelector('audio')).toHaveAttribute('src', '/api/sessions/s-1/audio/answer-2.wav');
  });

  it('shows strengths, gaps, the coach comment and the stronger outline', () => {
    show();

    expect(screen.getByRole('list', { name: 'Strengths' })).toHaveTextContent('Owned the problem');
    expect(screen.getByRole('list', { name: 'Gaps' })).toHaveTextContent('No measurable result');
    expect(screen.getByText('"A lot better" hides your result.')).toBeInTheDocument();
    const outline = screen.getByRole('list', { name: 'Stronger outline' });
    expect(within(outline).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Situation: On-call rotation, one engineer missing pages', 'Result: [add: missed pages after 60 days]']);
  });

  it('links Retry this question to Practice prefilled and Open question to the question', () => {
    show();

    expect(screen.getByRole('link', { name: 'Retry this question' })).toHaveAttribute('href', '/practice?question=people-underperformer');
    expect(screen.getByRole('link', { name: 'Retry this question' })).toHaveClass('button-primary');
    expect(screen.getByRole('link', { name: 'Open question' })).toHaveAttribute('href', '/question-bank/questions/people-underperformer');
    expect(screen.getByRole('link', { name: 'Save as story' })).toHaveAttribute('href', expect.stringMatching(/^\/story-bank\/new\?session=.+&question=1$/));
  });

  it('collapses a question scored 4 or more, and hides Open question when the question is gone', () => {
    show({ question: strong, exists: false, primary: false });

    expect(screen.getByRole('group', { name: /Q2 · Hiring fast/ })).not.toHaveAttribute('open');
    expect(screen.queryByRole('link', { name: 'Open question' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Retry this question' })).toHaveAttribute('href', '/practice');
    expect(screen.getByRole('link', { name: 'Retry this question' })).toHaveClass('button');
  });
});

describe('notes and coach hints in the review (029)', () => {
  it('lists the notes given during the interview and the coach hints used for the question', () => {
    const withHelp = session({
      answerNotes: [{ answer: 1, question: 1, score: 2, text: 'Add the result.' }, { answer: 3, question: 2, score: 4, text: 'Other question.' }],
      coachHints: [{ question: 1, atMs: 75_000, text: 'Use your on-call story.', story: { slug: 'on-call', title: 'On-call turnaround' }, auto: true }],
    });
    show({ session: withHelp });

    const notes = screen.getByRole('list', { name: 'Notes during the interview' });
    expect(notes).toHaveTextContent('2/5 · Add the result.');
    expect(notes).not.toHaveTextContent('Other question.');
    const hints = screen.getByRole('list', { name: 'Coach hints used' });
    expect(hints).toHaveTextContent('1:15 · Suggested story: On-call turnaround');
    expect(hints).toHaveTextContent('Use your on-call story.');
  });

  it('shows neither list without notes or hints', () => {
    show();
    expect(screen.queryByRole('list', { name: 'Notes during the interview' })).toBeNull();
    expect(screen.queryByRole('list', { name: 'Coach hints used' })).toBeNull();
  });
});
