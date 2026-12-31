import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FeedbackReport } from '@interview-prep/shared';
import { renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { lengthText, RehearsalPanel, suggestedStrength } from './RehearsalPanel.tsx';
import { storyView } from './fixtures.ts';

afterEach(() => vi.unstubAllGlobals());

const report = {
  questions: [{ score: 4 }],
  story: { slug: 'on-call', title: 'On-call turnaround', points: [{ label: 'Situation', text: 'Six-person team.', landed: true, note: 'Clear.' }, { label: 'Metric', text: '0 missed pages', landed: false, note: 'Say it.' }, { label: 'Task', text: 'Fix it.', landed: null, note: 'not judged' }] },
} as unknown as FeedbackReport;
const answer = (text: string) => ({ speaker: 'you' as const, kind: 'answer' as const, question: 1, text });

describe('RehearsalPanel', () => {
  it('lists the key points landed, missed and not judged, the length and the score, and sets the strength', async () => {
    const calls = stubFetch((c) => (c.url === '/api/stories/on-call/strength' ? { body: storyView({ strength: 4 }) } : c.url === '/api/stories/on-call' ? { body: storyView() } : undefined));
    const { user } = renderRoute('/f', '/f', <RehearsalPanel report={report} session={{ transcript: [answer('one two three')], delivery: [] }} />);
    expect(screen.getByRole('region', { name: 'Story rehearsal' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'On-call turnaround' })).toHaveAttribute('href', '/story-bank/on-call');
    expect(screen.getByText('landed:')).toBeInTheDocument();
    expect(screen.getByText('missed:')).toBeInTheDocument();
    expect(screen.getByText('not judged:')).toBeInTheDocument();
    expect(screen.getByText('Length: 3 words (aim for about 300)')).toBeInTheDocument();
    expect(screen.getByText('Score 4/5')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Set strength to 4' }));
    expect(await screen.findByText('Strength set to 4')).toBeInTheDocument();
    expect(calls.find((c) => c.method === 'PUT')!.body).toEqual({ strength: 4 });
  });

  it('says when the story is gone and offers no strength', async () => {
    stubFetch(() => undefined);
    renderRoute('/f', '/f', <RehearsalPanel report={report} session={{ transcript: [answer('one')], delivery: [] }} />);
    expect(await screen.findByText('This story is no longer in your bank.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'On-call turnaround' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Set strength/ })).toBeNull();
  });

  it('leaves small-talk replies out of a typed rehearsal\'s length (028)', () => {
    expect(lengthText({ transcript: [{ ...answer('fine thanks how are you'), question: 0 }, answer('one two three')], delivery: [] })).toBe('Length: 3 words (aim for about 300)');
  });

  it('measures a voice rehearsal by spoken time, and rounds the strength into 1 to 5', () => {
    const delivery = [{ answer: 1, seconds: 95, words: 200, wpm: 126, fillers: { total: 0, counts: {} }, pauses: { count: 0, longest: 0 } }];
    expect(lengthText({ transcript: [answer('x')], delivery })).toBe('Length: 1:35 spoken (aim for under 2:00)');
    expect([suggestedStrength(0.4), suggestedStrength(3.5), suggestedStrength(9)]).toEqual([1, 4, 5]);
  });
});
