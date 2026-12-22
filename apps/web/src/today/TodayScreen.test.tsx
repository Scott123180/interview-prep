import { ON_TRACK_SCHEDULE, type TodayView } from '@interview-prep/shared';
import { BEHIND } from '../plan/fixtures.ts';
import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { picksView } from '../picks/fixtures.ts';
import { renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { TodayScreen } from './TodayScreen.tsx';

afterEach(() => vi.unstubAllGlobals());

const READY = { layer: 'kestrel', layerName: 'Kestrel Health', round: 'Recruiter screen', category: 'behavioral', categoryName: 'Behavioral', target: 3, mean: 2.5, sessions: 2, label: 'almost' as const };

function todayView(extra: Partial<TodayView> = {}): TodayView {
  return {
    library: true, today: '2026-12-22',
    roles: { active: 3, next: { slug: 'kestrel', company: 'Kestrel Health', name: 'Recruiter screen', date: '2026-12-23' } },
    plan: { week: 2, ended: false, done: 2, planned: 5, plannedMinutes: 270, availableMinutes: 300, items: [{ id: 'i1', title: 'Pitch run', layer: 'kestrel', layerName: 'Kestrel Health', kind: 'mock', minutes: 30, status: 'todo' }, { id: 'i2', title: 'Stories', layer: 'foundation', layerName: 'Foundation', kind: 'story', minutes: 60, status: 'done' }], schedule: ON_TRACK_SCHEDULE },
    upcoming: [{ slug: 'kestrel', company: 'Kestrel Health', title: 'Staff SWE', name: 'Recruiter screen', date: '2026-12-23', days: 1, readiness: READY }],
    lastSession: { id: 's1', startedAt: '2026-12-18T12:00:00.000Z', type: 'Behavioral', signal: 'lean-hire', graded: true },
    inbox: { new: 2 }, unconfirmed: [{ slug: 'ferrous', company: 'Ferrous Pay' }], readiness: [READY, { ...READY, layer: 'foundation', layerName: 'Foundation', round: null, label: 'on-track' }], coach: { checkInDue: false }, ...extra,
  };
}

function open(today: TodayView = todayView(), picks = picksView()) {
  const calls = stubFetch((call) => (call.url === '/api/today' ? { body: today } : call.url === '/api/picks' ? { body: picks } : undefined));
  return { ...renderRoute('/today', '/today', <TodayScreen />), calls };
}

const region = (name: string) => screen.getByRole('region', { name });

describe('Today', () => {
  it('links to the coach and nudges a weekly check-in when one is due (015)', async () => {
    open(todayView({ coach: { checkInDue: true } }));
    const card = await screen.findByRole('region', { name: 'Weekly check-in' });
    expect(card).toHaveTextContent('Review your week with the coach.');
    expect(within(card).getByRole('link', { name: 'Check in' })).toHaveAttribute('href', '/coach?mode=check-in');
    expect(screen.getByRole('link', { name: 'Ask the coach' })).toHaveAttribute('href', '/coach');
  });

  it('shows no check-in nudge when none is due', async () => {
    open();
    await screen.findByText('Week 2 · 2 of 5 done');
    expect(screen.queryByRole('region', { name: 'Weekly check-in' })).toBeNull();
  });

  it('shows the behind banner with a Re-plan link when behind, and nothing when on track (014)', async () => {
    const base = todayView();
    open(todayView({ plan: { ...base.plan!, schedule: BEHIND } }));
    const banner = await screen.findByRole('complementary', { name: 'Behind schedule' });
    expect(banner).toHaveTextContent('2 items behind (1.5 h).');
    expect(banner).toHaveTextContent('No problem — the coach has a lighter version ready.');
    expect(within(banner).getByRole('link', { name: 'Re-plan' })).toHaveAttribute('href', '/plan/catch-up');
  });

  it('shows no banner when on track or only slightly behind', async () => {
    const base = todayView();
    open(todayView({ plan: { ...base.plan!, schedule: { ...BEHIND, state: 'slightly-behind', label: 'Slightly behind' } } }));
    await screen.findByText('Week 2 · 2 of 5 done');
    expect(screen.queryByRole('complementary', { name: 'Behind schedule' })).toBeNull();
  });

  it('greets with the date and the roles line, and shows the pick as the one primary action', async () => {
    open();
    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
    expect(await screen.findByText(/^Good (morning|afternoon|evening)\. It’s Tuesday, Dec 22\.$/)).toBeInTheDocument();
    expect(screen.getByText('3 active roles · next: Kestrel Health · Recruiter screen, Dec 23')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Start: Pitch run' })).toHaveClass('button-primary');
    expect(document.querySelectorAll('.button-primary')).toHaveLength(1);
  });

  it('shows this week’s progress, capacity and today’s items', async () => {
    open();
    await screen.findByText('Week 2 · 2 of 5 done');
    const week = region('This week');
    expect(week).toHaveTextContent('4.5 h planned / 5 h available');
    expect(week).toHaveTextContent('Kestrel Health Pitch runMock · 30 min');
    expect(week).toHaveTextContent('✓ Done');
    expect(within(week).getByRole('link', { name: 'Open plan' })).toHaveAttribute('href', '/plan');
  });

  it('lists coming rounds with readiness, the last session, the inbox and readiness by role', async () => {
    const { user } = open();
    const coming = await screen.findByRole('region', { name: 'Coming up' });
    expect(coming).toHaveTextContent('Dec 23Kestrel Health · Recruiter screen');
    await user.click(within(coming).getByRole('button', { name: 'Almost there' }));
    expect(coming).toHaveTextContent('2.5 of 5 (target 3) from 2 graded sessions');
    expect(region('Last session')).toHaveTextContent('Behavioral · Dec 18 · Lean hire');
    expect(within(region('Last session')).getByRole('link', { name: 'Open report' })).toHaveAttribute('href', '/feedback/s1');
    expect(region('Inbox')).toHaveTextContent('2 new in your inbox');
    expect(within(region('Inbox')).getByRole('link', { name: 'Open inbox' })).toHaveAttribute('href', '/inbox');
    const readiness = region('Readiness by role');
    expect(within(readiness).getByRole('heading', { name: 'Kestrel Health' })).toBeInTheDocument();
    expect(within(readiness).getByRole('heading', { name: 'Foundation' })).toBeInTheDocument();
  });

  it('nudges to confirm an unconfirmed level', async () => {
    open();
    const link = await screen.findByRole('link', { name: 'Confirm level: Ferrous Pay' });
    expect(link).toHaveAttribute('href', '/roles/ferrous');
    expect(region('Nudges')).toHaveTextContent('Confirm Ferrous Pay’s level so practice grades at the right bar.');
  });

  it('puts Get started first without a plan, with no pick, week or readiness', async () => {
    open(todayView({ plan: null, readiness: [], lastSession: null, upcoming: [], inbox: { new: 0 } }), picksView({ hasPlan: false, pick: null, alternates: [] }));
    expect(await screen.findByRole('link', { name: 'Get started' })).toHaveClass('button-primary');
    expect(screen.getByText('No plan yet. Your coach picks what to practice once you have one.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'This week' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Readiness by role' })).toBeNull();
    expect(region('Coming up')).toHaveTextContent('Nothing in the next 14 days.');
    expect(region('Last session')).toHaveTextContent('No sessions yet.');
    expect(region('Inbox')).toHaveTextContent('Nothing new in your inbox.');
  });

  it('asks for a library folder without one', async () => {
    open(todayView({ library: false }));
    expect(await screen.findByRole('link', { name: 'Open Settings' })).toHaveAttribute('href', '/settings');
    expect(screen.queryByRole('region', { name: "Coach's pick" })).toBeNull();
  });
});
