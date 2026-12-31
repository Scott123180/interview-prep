import { render, screen, within } from '@testing-library/react';
import type { DeliveryMetrics, TranscriptEntry } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { AnswerShapePanel } from './AnswerShapePanel.tsx';
import { answerContext } from './answerShape.ts';

const metrics: DeliveryMetrics = { seconds: 62, words: 140, wpm: 135, fillers: { total: 1, counts: { um: 1 } }, pauses: { count: 0, longest: 0 } };

describe('Answer shape panel (026)', () => {
  it('says there is no answer yet instead of a zero word count (D-419)', () => {
    render(<AnswerShapePanel answered="" draft="" star={false} />);
    expect(screen.getByText('No answer yet for this question')).toBeInTheDocument();
    expect(screen.queryByText(/Words/)).toBeNull();
  });

  it('counts the words already sent for the question and the draft', () => {
    render(<AnswerShapePanel answered="I set up one-on-ones." draft="Then we shipped" star={false} />);
    expect(screen.getByText('Words for this question: 7')).toBeInTheDocument();
  });

  it('heads the delivery of an answer in review as not sent yet (D-418)', () => {
    render(<AnswerShapePanel answered="" draft="The launch slipped." star delivery={{ review: metrics, session: [] }} />);
    expect(screen.getByRole('heading', { name: 'This answer (not sent yet)' })).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Delivery' })).getByText('Pace 135 words/min')).toBeInTheDocument();
  });

  it('heads the delivery of the last sent voice answer with its question and follow-up', () => {
    render(<AnswerShapePanel answered="" draft="" star delivery={{ last: { metrics, question: 2, followUp: true }, session: [metrics] }} />);
    expect(screen.getByRole('heading', { name: 'Last voice answer · Question 2, follow-up' })).toBeInTheDocument();
  });

  it('shows the time to start of the last answer', () => {
    render(<AnswerShapePanel answered="Done." draft="" star={false} lastStart={4.2} />);
    expect(screen.getByText('Time to start, last answer: 4.2 s')).toBeInTheDocument();
  });

  it('keeps lighting the STAR parts it detects (D-416)', () => {
    render(<AnswerShapePanel answered="The situation was tense." draft="As a result we shipped" star />);
    const star = screen.getByRole('list', { name: 'STAR' });
    expect(within(star).getByLabelText('Situation: found')).toBeInTheDocument();
    expect(within(star).getByLabelText('Result: found')).toBeInTheDocument();
    expect(within(star).getByLabelText('Task: not yet')).toBeInTheDocument();
  });
});

describe('answerContext', () => {
  const transcript: TranscriptEntry[] = [
    { speaker: 'interviewer', kind: 'question', question: 1, text: 'Q1' },
    { speaker: 'you', kind: 'answer', question: 1, text: 'A1' },
    { speaker: 'interviewer', kind: 'follow-up', question: 1, text: 'F1' },
    { speaker: 'you', kind: 'answer', question: 1, text: 'A2' },
    { speaker: 'interviewer', kind: 'question', question: 2, text: 'Q2' },
    { speaker: 'you', kind: 'answer', question: 2, text: 'A3' },
  ];

  it('gives the question of the nth answer and whether it answered a follow-up', () => {
    expect(answerContext(transcript, 1)).toEqual({ question: 1, followUp: false });
    expect(answerContext(transcript, 2)).toEqual({ question: 1, followUp: true });
    expect(answerContext(transcript, 3)).toEqual({ question: 2, followUp: false });
    expect(answerContext(transcript, 4)).toEqual({ question: null, followUp: false });
  });
});
