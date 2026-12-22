import { screen, within } from '@testing-library/react';
import type { Attempt } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { AttemptsCard } from './AttemptsCard.tsx';
import { attempt } from './fixtures.ts';

const NEW = attempt();
const OLD = attempt({
  sessionId: '2026-11-30-behavioral-bar-raiser',
  startedAt: new Date(2026, 10, 30, 17, 0).toISOString(),
  persona: { id: 'bar-raiser', name: 'Bar raiser' },
  report: { state: 'ready', signal: 'lean-no' },
  entries: [{ speaker: 'you', kind: 'answer', question: 1, text: 'I looked at the logs myself.' }],
  review: { score: 2, comment: 'No roles.', strengths: ['Fast'], gaps: ['No incident lead'], highlights: [{ quote: 'I looked at the logs myself.', kind: 'vague', note: 'Set roles first.' }] },
});
const UNGRADED = attempt({ sessionId: '2026-12-15-behavioral-staff-engineer', startedAt: new Date(2026, 11, 15, 18).toISOString(), report: { state: 'none', signal: null }, review: null });

function open(attempts: Attempt[], practiceLink: string | null = '/practice?question=q-incident') {
  stubFetch((call) => (call.url === '/api/questions/q-incident/attempts' ? { body: { attempts } } : undefined));
  return renderRoute('/q', '/q', <AttemptsCard questionId="q-incident" practiceLink={practiceLink} />);
}

describe('Your attempts', () => {
  it('lists each attempt with its date, persona, signal, score, report link and highlights', async () => {
    open([NEW, UNGRADED, OLD]);

    const items = await screen.findAllByRole('listitem', { name: /^Attempt/ });
    expect(items).toHaveLength(3);
    const first = items[0]!;
    expect(within(first).getByRole('link', { name: 'Wed, Dec 9 · Hiring manager · Senior EM' })).toHaveAttribute('href', '/history/2026-12-09-behavioral-hiring-manager');
    expect(first).toHaveTextContent('Lean hire');
    expect(first).toHaveTextContent('4/5');
    expect(within(first).getByRole('link', { name: 'Report' })).toHaveAttribute('href', '/feedback/2026-12-09-behavioral-hiring-manager');
    expect(within(first).getByRole('list', { name: 'Highlights' })).toHaveTextContent('Strong: "We rolled back in 22 minutes."');
    expect(within(items[1]!).getByText('Not graded')).toBeInTheDocument();
    expect(within(items[1]!).queryByRole('link', { name: 'Report' })).toBeNull();
    expect(within(items[2]!).getByRole('list', { name: 'Highlights' })).toHaveTextContent('Vague: "I looked at the logs myself." Set roles first.');
  });

  it('plays the kept recordings of an attempt (017)', async () => {
    open([attempt({ recordings: [{ entry: 1, file: 'answer-1.webm' }] }), UNGRADED]);
    const items = await screen.findAllByRole('listitem', { name: /^Attempt/ });
    expect(within(items[0]!).getByRole('figure', { name: 'Your answer, recorded' }).querySelector('audio')).toHaveAttribute('src', '/api/sessions/2026-12-09-behavioral-hiring-manager/audio/answer-1.webm');
    expect(within(items[1]!).queryByRole('figure')).toBeNull();
  });

  it('says the question has not been practiced, with a link to practice it', async () => {
    open([]);
    expect(await screen.findByText('Not practiced yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Practice it now' })).toHaveAttribute('href', '/practice?question=q-incident');
  });

  it('offers no practice link for a question that cannot be practiced yet', async () => {
    open([], null);
    expect(await screen.findByText('Not practiced yet.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Practice it now' })).toBeNull();
  });

  it('does not offer comparing a single attempt', async () => {
    open([NEW]);
    await screen.findAllByRole('listitem', { name: /^Attempt/ });
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('compares two selected attempts side by side, older first, and disables a third choice', async () => {
    const { user } = open([NEW, UNGRADED, OLD]);
    await screen.findAllByRole('listitem', { name: /^Attempt/ });
    expect(screen.getByText('Select two attempts to compare them side by side.')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Compare Wed, Dec 9' }));
    await user.click(screen.getByRole('checkbox', { name: 'Compare Mon, Nov 30' }));

    expect(screen.getByRole('checkbox', { name: 'Compare Tue, Dec 15' })).toBeDisabled();
    const comparison = screen.getByRole('region', { name: 'Comparison' });
    const columns = within(comparison).getAllByRole('article');
    expect(columns.map((c) => within(c).getByRole('heading', { level: 3 }).textContent)).toEqual(['Mon, Nov 30 · Bar raiser', 'Wed, Dec 9 · Hiring manager']);
    expect(columns[0]).toHaveTextContent('2/5');
    expect(columns[0]).toHaveTextContent('You: I looked at the logs myself.');
    expect(within(columns[0]!).getByRole('list', { name: 'Gaps' })).toHaveTextContent('No incident lead');
    expect(within(columns[1]!).getByRole('list', { name: 'Strengths' })).toHaveTextContent('Named an incident lead');
  });

  it('shows Not graded in the comparison for an ungraded attempt', async () => {
    const { user } = open([NEW, UNGRADED]);
    await screen.findAllByRole('listitem', { name: /^Attempt/ });
    await user.click(screen.getByRole('checkbox', { name: 'Compare Wed, Dec 9' }));
    await user.click(screen.getByRole('checkbox', { name: 'Compare Tue, Dec 15' }));

    const columns = within(screen.getByRole('region', { name: 'Comparison' })).getAllByRole('article');
    expect(columns[1]).toHaveTextContent('Not graded');
  });
});
