import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LoopView, RoleDetail, Scale } from '@interview-prep/shared';
import { detail, summary } from '../roles/fixtures.ts';
import { scale, sessionView } from './fixtures.ts';
import { PracticeScreen } from './PracticeScreen.tsx';
import { renderAt, stubApi } from './testing.tsx';

afterEach(() => vi.unstubAllGlobals());

const SLUG = 'northwind-senior-em';
const future = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const ROUNDS = [
  { name: 'System design', date: future(3), done: false },
  { name: 'Behavioral', date: future(2), done: false },
  { name: 'Lunch', date: null, done: false },
  { name: 'People management', date: future(1), done: true },
];
const withLoops: Scale = {
  tracks: {
    em: { ...scale.tracks.em, loop: [{ name: 'Recruiter screen', type: 'open-ended', persona: 'hiring-manager' }, { name: 'Hiring manager', type: 'people-management', persona: 'hiring-manager' }, { name: 'Behavioral', type: 'behavioral', persona: 'bar-raiser' }] },
    ic: { ...scale.tracks.ic, loop: [{ name: 'Coding', type: 'coding', persona: 'bar-raiser' }, { name: 'System design', type: 'system-design' }] },
  },
};
const CONFIRMED = { id: 'senior_em', status: 'confirmed' as const, setBy: 'ai' as const, confidence: null, rationale: null, evidence: [], forLevelName: null, at: '2026-12-01T09:00:00.000Z', confirmedAt: null };
const roleList = { roles: [summary({ slug: SLUG, company: 'Northwind Robotics', level: { id: 'senior_em', name: 'Senior EM', status: 'confirmed' } })], issues: [], library: true };
const loopView = (over: Partial<LoopView> = {}): LoopView => ({
  id: 'x-loop', file: '/lib/loops/x-loop.yaml', title: 'Senior EM loop', role: null, level: { id: 'senior_em', name: 'Senior EM' }, createdAt: '2026-12-30T09:00:00.000Z',
  rounds: [], next: null, running: 1, finished: false, debrief: null, ...over,
});

function stub(options: { role?: RoleDetail; scale?: Scale; refuse?: string } = {}) {
  const posts: unknown[] = [];
  const api = stubApi((call) => {
    if (call.method !== 'POST') return undefined;
    posts.push(call.body);
    if (options.refuse) return { status: 422, body: { error: { code: 'validation_failed', message: options.refuse } } };
    return { status: 201, body: { loop: loopView(), session: sessionView({ id: 's-loop' }) } };
  }, { '/api/scale': options.scale ?? withLoops, '/api/roles': roleList, [`/api/roles/${SLUG}`]: options.role ?? detail({ slug: SLUG, rounds: ROUNDS, level: CONFIRMED }) });
  return { ...api, posts };
}

const open = (path = '/practice?tab=all') => renderAt(path, '/practice', <PracticeScreen />);
const radio = (name: RegExp | string) => screen.getByRole('radio', { name });
const roundGroups = () => within(screen.getByRole('region', { name: 'Rounds' })).getAllByRole('group');

describe('Full loop in Practice', () => {
  it('replaces Interviewer, Pushback and Questions from with the rounds, at 45 min per round', async () => {
    stub();
    const { user } = open();
    await user.click(await screen.findByRole('radio', { name: /^Full loop/ }));
    expect(screen.getByRole('radio', { name: '45 min' })).toBeChecked();
    expect(screen.getByRole('group', { name: 'Length per round' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Interviewer' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Questions from' })).toBeNull();
    expect(screen.getByText('The standard loop for Engineering manager.')).toBeInTheDocument();
    expect(roundGroups().map((g) => g.getAttribute('aria-label') ?? within(g).getByText(/^Round/).textContent)).toEqual(['Round 1: Recruiter screen', 'Round 2: Hiring manager', 'Round 3: Behavioral']);
    expect(screen.getByText('3 rounds · about 2 h 15 min')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start loop' })).toBeEnabled();
  });

  it('offers small talk for round 1 and sends it with the loop (028)', async () => {
    const { posts } = stub();
    const { user } = open('/practice?type=full-loop');

    await user.click(await screen.findByRole('checkbox', { name: 'Start round 1 with small talk' }));
    await user.click(screen.getByRole('button', { name: 'Start loop' }));

    await waitFor(() => expect(posts[0]).toMatchObject({ smallTalk: true }));
  });

  it('disables small talk when round 1 is a coding or system design round (028)', async () => {
    stub();
    const { user } = open('/practice?type=full-loop');
    await user.click(await screen.findByRole('radio', { name: 'Senior' }));

    expect(screen.getByRole('checkbox', { name: 'Start round 1 with small talk' })).toBeDisabled();
    expect(screen.getByText('Small talk is offered before behavioral, people management and open-ended interviews.')).toBeInTheDocument();
  });

  it('lists the standard IC loop for an IC level, with design timed by phase', async () => {
    stub();
    const { user } = open('/practice?type=full-loop');
    await user.click(await screen.findByRole('radio', { name: 'Senior' }));
    expect(screen.getByText('The standard loop for Individual contributor.')).toBeInTheDocument();
    expect(screen.getAllByRole('combobox', { name: 'Type' }).map((s) => (s as HTMLSelectElement).value)).toEqual(['coding', 'system-design']);
    expect(screen.getAllByRole('combobox', { name: 'Interviewer' }).map((s) => (s as HTMLSelectElement).value)).toEqual(['bar-raiser', 'hiring-manager']);
  });

  it('says when the scale has no standard loop, and Start loop is disabled', async () => {
    stub({ scale });
    open('/practice?type=full-loop');
    expect(await screen.findByText(/Your scale has no standard loop for Engineering manager/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start loop' })).toBeDisabled();
  });

  it("lists a role's upcoming rounds with their types; a round without a type is left out until one is picked", async () => {
    stub();
    const { user } = open('/practice?type=full-loop');
    await user.click(await screen.findByRole('radio', { name: 'Northwind Robotics · Senior EM' }));
    expect(await screen.findByText("Northwind Robotics's upcoming rounds, in order.")).toBeInTheDocument();
    expect(radio(/^Full loop/)).toBeChecked();
    expect(screen.queryByRole('combobox', { name: 'Round' })).toBeNull();
    const types = () => screen.getAllByRole('combobox', { name: 'Type' }).map((s) => (s as HTMLSelectElement).value);
    expect(types()).toEqual(['behavioral', 'system-design', '']);
    expect(screen.getByText('2 rounds · about 1 h 30 min')).toBeInTheDocument();
    await user.selectOptions(screen.getAllByRole('combobox', { name: 'Type' })[2]!, 'open-ended');
    expect(screen.getByText('3 rounds · about 2 h 15 min')).toBeInTheDocument();
  });

  it('disables Start loop with a hint when every round is left out', async () => {
    stub();
    const { user } = open('/practice?type=full-loop');
    for (const select of await screen.findAllByRole('combobox', { name: 'Type' })) await user.selectOptions(select, 'Leave out');
    expect(screen.getByRole('button', { name: 'Start loop' })).toBeDisabled();
    expect(screen.getByText('Pick a type for at least one round.')).toBeInTheDocument();
  });

  it('sends the included rounds and the shared choices, then opens round 1', async () => {
    const { posts, calls } = stub();
    const { user } = open('/practice?type=full-loop');
    await user.click(await screen.findByRole('radio', { name: 'Northwind Robotics · Senior EM' }));
    await screen.findByText("Northwind Robotics's upcoming rounds, in order.");
    await user.selectOptions(screen.getAllByRole('combobox', { name: 'Interviewer' })[0]!, 'bar-raiser');
    await user.click(screen.getByRole('radio', { name: '60 min' }));
    await user.click(screen.getByRole('button', { name: 'Start loop' }));
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/live/s-loop'));
    expect(calls.find((c) => c.method === 'POST')?.url).toBe('/api/loops');
    expect(posts[0]).toEqual({
      level: 'senior_em', length: { kind: 'minutes', minutes: 60 }, answerBy: 'typing', interviewerVoice: false, role: { slug: SLUG },
      rounds: [{ name: 'Behavioral', type: 'behavioral', persona: 'bar-raiser' }, { name: 'System design', type: 'system-design', persona: 'hiring-manager' }],
    });
  });

  it('shows a refusal naming the round', async () => {
    stub({ refuse: 'Round 2 (Coding): No questions match this choice.' });
    const { user } = open('/practice?type=full-loop');
    await user.click(await screen.findByRole('button', { name: 'Start loop' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Round 2 (Coding): No questions match this choice.');
  });

  it('falls back to the standard loop for a role without upcoming rounds, linking to the role page', async () => {
    stub({ role: detail({ slug: SLUG, rounds: [] }) });
    const { user } = open('/practice?type=full-loop');
    await user.click(await screen.findByRole('radio', { name: 'Northwind Robotics · Senior EM' }));
    expect(await screen.findByText(/Northwind Robotics has no upcoming rounds, so this is the standard loop for Engineering manager/)).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Rounds' })).getByRole('link', { name: 'role page' })).toHaveAttribute('href', `/roles/${SLUG}`);
    expect(screen.getAllByRole('combobox', { name: 'Type' })).toHaveLength(3);
  });

  it('opens on Full loop for the role from a Prep tab link', async () => {
    stub();
    open(`/practice?role=${SLUG}&type=full-loop`);
    expect(await screen.findByText("Northwind Robotics's upcoming rounds, in order.")).toBeInTheDocument();
    expect(radio(/^Full loop/)).toBeChecked();
  });
});
