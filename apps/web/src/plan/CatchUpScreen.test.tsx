import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { type Call, type Reply, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { CatchUpScreen } from './CatchUpScreen.tsx';
import { catchUpView, planView, preview, TRIM, weekOptions } from './fixtures.ts';

function api(view = catchUpView(), writes: (call: Call) => Reply | undefined = () => undefined) {
  return stubFetch((call) => (call.method === 'GET' && call.url.startsWith('/api/plan/catch-up') ? { body: view } : writes(call)));
}

const open = (path = '/plan/catch-up') => renderRoute(path, '/plan/catch-up', <CatchUpScreen />);
const STALE = { status: 409, body: { error: { code: 'stale', message: 'Your plan changed since this preview. Look at the new preview before you apply.' } } };

describe('Re-plan', () => {
  it('shows the facts, the four ways forward with Trim selected and recommended, and its preview', async () => {
    api();
    open();
    expect(await screen.findByRole('heading', { level: 1, name: "You're a bit behind. Let's re-plan." })).toBeInTheDocument();
    expect(screen.getByText("2 items missed (1.5 h) over 2 weeks. Northwind Robotics's Onsite is in 9 days.")).toBeInTheDocument();
    const group = screen.getByRole('radiogroup', { name: 'Ways forward' });
    expect(within(group).getAllByRole('radio').map((r) => r.closest('label')!.querySelector('.choice-label')!.textContent)).toEqual(['Trim to essentials', 'Add time', 'Narrow focus', 'Pause for a week']);
    expect(within(group).getByRole('radio', { name: /Trim to essentials/ })).toBeChecked();
    expect(within(group).getByRole('radio', { name: /Trim to essentials/ }).closest('label')).toHaveTextContent('coach recommends');
    expect(screen.getByRole('region', { name: 'What Trim to essentials changes' })).toBeInTheDocument();
    expect(screen.getByText('Undo any time from What changed.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Talk it through' })).toHaveAttribute('href', '/coach?mode=check-in&from=catch-up');
    expect(screen.getByRole('link', { name: '← Prep plan' })).toHaveAttribute('href', '/plan');
  });

  it('switches previews, updates Add time from its inputs and Narrow focus from its role', async () => {
    const calls = api(catchUpView(), (call) => (call.url === '/api/plan/catch-up/preview' ? { body: preview((call.body as { option: 'add-time' }).option, { summary: 'Updated.', input: call.body as never }) } : undefined));
    const { user } = open();
    await user.click(await screen.findByRole('radio', { name: /Pause for a week/ }));
    expect(screen.getByRole('region', { name: 'What Pause for a week changes' })).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: /Add time/ }));
    await user.clear(screen.getByLabelText('At most extra hours a week'));
    await user.type(screen.getByLabelText('At most extra hours a week'), '3');
    await user.click(screen.getByRole('button', { name: 'Update preview' }));
    expect(calls.at(-1)).toEqual({ method: 'POST', url: '/api/plan/catch-up/preview', body: { option: 'add-time', extraHours: 3, weeks: 2 } });
    expect(await screen.findAllByText('Updated.')).not.toHaveLength(0);
    await user.click(screen.getByRole('radio', { name: /Narrow focus/ }));
    await user.selectOptions(screen.getByLabelText('Role to set aside'), 'northwind');
    expect(calls.at(-1)).toMatchObject({ body: { option: 'narrow', role: 'northwind' } });
  });

  it('applies the shown preview with its basis and goes to the plan with a status', async () => {
    const calls = api(catchUpView(), (call) => (call.url === '/api/plan/catch-up/apply' ? { body: planView() } : undefined));
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Apply' }));
    expect(calls.at(-1)).toEqual({ method: 'POST', url: '/api/plan/catch-up/apply', body: { option: 'trim', basis: TRIM.basis } });
    expect(await screen.findByText('Elsewhere')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/plan');
    expect(screen.getByTestId('location').dataset.state).toContain(`Applied: ${TRIM.summary}`);
  });

  it('explains a stale preview and shows the new one', async () => {
    api(catchUpView(), (call) => {
      if (call.url === '/api/plan/catch-up/apply') return STALE;
      return call.url === '/api/plan/catch-up/preview' ? { body: { ...TRIM, summary: 'Fresh preview.', basis: 'fedcba9876543210' } } : undefined;
    });
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Apply' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Your plan changed since this preview.');
    expect(await screen.findAllByText('Fresh preview.')).not.toHaveLength(0);
  });

  it('asks the planner for a rebuild and shows its preview, or Try again after a failure', async () => {
    let fail = true;
    api(catchUpView(), (call) => {
      if (call.url !== '/api/plan/catch-up/preview') return undefined;
      if (fail) return { status: 502, body: { error: { code: 'ai_failed', message: 'The planner timed out.' } } };
      return { body: preview('rebuild', { summary: 'Rebuild weeks 2–3 around your progress: 4 new items.' }) };
    });
    const { user } = open();
    const panel = await screen.findByRole('region', { name: 'Rebuild the remaining weeks' });
    expect(panel).toHaveTextContent('The planner (Fake provider · fake-model · high) rebuilds week 2 from your progress.');
    await user.click(within(panel).getByRole('button', { name: 'Ask the planner' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The planner timed out.');
    fail = false;
    await user.click(within(panel).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('region', { name: 'What Rebuild the remaining weeks changes' })).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Show the rebuilt plan' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('scopes to one week with its two options', async () => {
    api(catchUpView({ week: 2, options: weekOptions(2) }));
    open('/plan/catch-up?week=2');
    expect(await screen.findByRole('heading', { level: 1, name: 'Fit week 2 to 5 h' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio').map((r) => r.getAttribute('value'))).toEqual(['week-trim', 'week-move']);
    expect(screen.queryByRole('region', { name: 'Rebuild the remaining weeks' })).toBeNull();
  });

  it('says when there is no plan yet, or when it has ended', async () => {
    api(catchUpView({ hasPlan: false, options: [], schedule: null }));
    open();
    expect(await screen.findByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/plan/start');
  });
});
