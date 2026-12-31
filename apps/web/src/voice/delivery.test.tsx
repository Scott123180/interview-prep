import type { DeliveryMetrics, SessionView } from '@interview-prep/shared';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DeliveryCard, DeliveryLines, deliveryLines, formatSeconds, SessionDelivery, summaryLine } from './DeliveryPanel.tsx';

const metrics: DeliveryMetrics = { seconds: 104.2, words: 251, wpm: 145, fillers: { total: 3, counts: { um: 2, 'you know': 1 } }, pauses: { count: 1, longest: 4.2 } };

describe('delivery text', () => {
  it('formats seconds as m:ss', () => {
    expect(formatSeconds(104.2)).toBe('1:44');
    expect(formatSeconds(5)).toBe('0:05');
  });

  it('describes one answer', () => {
    expect(deliveryLines(metrics)).toEqual(['Length 1:44 · 251 words', 'Pace 145 words/min', 'Fillers 3 (um ×2, you know ×1)', 'Long pauses 1 (longest 4.2 s)']);
    expect(deliveryLines({ ...metrics, fillers: { total: 0, counts: {} }, pauses: { count: 0, longest: 0 } }).slice(2)).toEqual(['Fillers 0', 'Long pauses 0']);
  });

  it('sums up the session', () => {
    expect(summaryLine([metrics, { ...metrics, wpm: 147 }])).toBe('This session: 2 voice answers · 145 words/min · 1.7 fillers/min');
    expect(summaryLine([metrics])).toBe('This session: 1 voice answer · 145 words/min · 1.7 fillers/min');
  });

  it('renders the lines as a list', () => {
    render(<DeliveryLines metrics={metrics} />);
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(deliveryLines(metrics));
  });
});

describe('Delivery card (report and session page)', () => {
  it('shows nothing without voice answers', () => {
    const { container } = render(<DeliveryCard delivery={[]} answers={3} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('summarizes the voice answers of the session', () => {
    render(<DeliveryCard delivery={[{ answer: 1, ...metrics }, { answer: 3, ...metrics, seconds: 268 }]} answers={3} />);
    expect(screen.getByRole('heading', { name: 'Delivery' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Answered by voice: 2 of 3 answers',
      'Speaking time 6:12',
      'Average pace 81 words/min',
      'Fillers 6 (1 per minute)',
      'Long pauses 2',
    ]);
  });

  it('adds the average and the longest time to start, naming its question (026)', () => {
    const starts = [{ answer: 1, seconds: 2 }, { answer: 3, seconds: 7.5 }];
    render(<DeliveryCard delivery={[{ answer: 1, ...metrics }]} answers={3} starts={starts} questionOf={(n) => (n === 3 ? 2 : 1)} />);
    expect(screen.getAllByRole('listitem').at(-1)).toHaveTextContent('Average time to start 4.8 s · longest 7.5 s (Question 2)');
  });

  it('shows only the time to start for a session answered by typing', () => {
    render(<DeliveryCard delivery={[]} answers={2} starts={[{ answer: 1, seconds: 3 }]} />);
    expect(screen.getByRole('heading', { name: 'Delivery' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Average time to start 3 s · longest 3 s']);
  });
});

describe('SessionDelivery (028)', () => {
  it('counts interview answers only, not small-talk replies', () => {
    const transcript: SessionView['transcript'] = [
      { speaker: 'interviewer', kind: 'small-talk', question: 0, text: 'Hi!' },
      { speaker: 'you', kind: 'answer', question: 0, text: 'Hello.' },
      { speaker: 'interviewer', kind: 'question', question: 1, text: 'Q?' },
      { speaker: 'you', kind: 'answer', question: 1, text: 'Answer.' },
    ];
    const delivery = [{ answer: 2, seconds: 30, words: 60, wpm: 120, fillers: { total: 0, counts: {} }, pauses: { count: 0, longest: 0 } }];
    render(<SessionDelivery session={{ transcript, delivery, timeToStart: [] } as unknown as SessionView} />);
    expect(screen.getByText(/Answered by voice: 1 of 1 answer/)).toBeInTheDocument();
  });
});
