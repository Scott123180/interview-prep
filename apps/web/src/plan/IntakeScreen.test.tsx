import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { type Call, type Reply, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { intakeView, planView, roleSummary, SCALE, TAXONOMY } from './fixtures.ts';
import { IntakeScreen } from './IntakeScreen.tsx';

function api(intake = intakeView(), build?: (call: Call) => Reply) {
  const roles = { roles: [roleSummary(), roleSummary({ slug: 'gone', company: 'Gone Inc', stage: 'closed' })], issues: [], library: true };
  return stubFetch((call) => {
    if (call.method === 'POST' && call.url === '/api/plan') return build ? build(call) : { body: planView() };
    const replies: Record<string, unknown> = { '/api/plan/intake': intake, '/api/scale': SCALE, '/api/taxonomy': TAXONOMY, '/api/roles': roles };
    return replies[call.url] !== undefined ? { body: replies[call.url] } : undefined;
  });
}

const open = () => renderRoute('/plan/start', '/plan/start', <IntakeScreen />);
const next = () => screen.getByRole('button', { name: 'Next' });

describe('Getting started', () => {
  it('walks the four steps and builds the plan from the answers', async () => {
    const calls = api();
    const { user } = open();
    expect(await screen.findByRole('heading', { level: 1, name: "Let's build your prep plan" })).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Steps' })).getByText('1 · Direction')).toHaveAttribute('aria-current', 'step');
    await user.click(screen.getByRole('checkbox', { name: 'Engineering manager' }));
    await user.click(screen.getByRole('radio', { name: 'Senior EM' }));
    await user.click(screen.getByRole('checkbox', { name: /^Northwind Robotics · Senior EM · Onsite Jan 14/ }));
    expect(screen.queryByText(/Gone Inc/)).toBeNull();
    await user.click(next());
    expect(screen.getByRole('form', { name: 'About you' })).toBeInTheDocument();
    expect(screen.getByText(/Sent to the planner \(Fake provider · fake-model · high\)/)).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Hours a week'));
    await user.type(screen.getByLabelText('Hours a week'), '4.5');
    await user.click(screen.getByRole('checkbox', { name: 'Thu' }));
    await user.click(next());
    await user.click(within(screen.getByRole('group', { name: 'Behavioral' })).getByRole('radio', { name: '4' }));
    await user.click(next());
    await user.click(screen.getByRole('button', { name: 'Build my plan' }));
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ tracks: ['em'], targetLevels: { em: 'senior_em' }, weeks: 4, weeklyHours: 4.5, days: ['mon', 'wed', 'sat'], roles: ['northwind'], selfRatings: { behavioral: 4 } });
    expect(await screen.findByRole('heading', { name: 'Draft plan · Foundation + 1 role overlay · 5 h a week' })).toBeInTheDocument();
    expect(screen.getByText('Design and values.', { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open my plan' })).toHaveAttribute('href', '/plan');
  });

  it('names what blocks a step and marks the fields', async () => {
    api();
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Next' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Pick at least one direction.');
    expect(screen.getByRole('group', { name: "Where you're headed" })).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('form', { name: 'Direction' })).toBeInTheDocument();
  });

  it('prefills from the saved intake, says which roles were left out, and offers a rebuild', async () => {
    const saved = { tracks: ['em' as const], targetLevels: { em: 'senior_em' }, weeks: 6, weeklyHours: 5, days: ['mon' as const], roles: ['northwind', 'gone'], selfRatings: {} };
    api(intakeView({ intake: saved, hasPlan: true }));
    const { user } = open();
    expect(await screen.findByText('Left out roles that are closed or archived.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Prep plan' })).toHaveAttribute('href', '/plan');
    expect(screen.getByRole('radio', { name: 'Senior EM' })).toBeChecked();
    expect(screen.getByLabelText('Weeks')).toHaveValue(6);
    await user.click(next());
    await user.click(next());
    await user.click(next());
    expect(screen.getByText('Your current plan is replaced; undo it from What changed.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rebuild my plan' })).toBeInTheDocument();
  });

  it('shows a failure with Try again, and server field errors on their step', async () => {
    let reply: Reply = { status: 502, body: { error: { code: 'plan_rejected', message: "The planner's draft has no items. Try again." } } };
    api(intakeView({ intake: { tracks: ['em'], targetLevels: { em: 'senior_em' }, weeks: 4, weeklyHours: 5, days: ['mon'], roles: [], selfRatings: {} } }), () => reply);
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Next' }));
    await user.click(next());
    await user.click(next());
    await user.click(screen.getByRole('button', { name: 'Build my plan' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("The planner's draft has no items. Try again.");
    reply = { status: 422, body: { error: { code: 'validation_failed', message: 'Fix', fields: [{ field: 'roles', message: '"x" is not an active role.' }] } } };
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('form', { name: 'Direction' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('"x" is not an active role.');
  });

  it('asks for a library first', async () => {
    api(intakeView({ library: false, file: null }));
    open();
    expect(await screen.findByText(/Choose a library folder in Settings to keep your plan/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open Settings' })).toHaveAttribute('href', '/settings');
  });
});
