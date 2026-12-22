import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { type Call, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { detail } from './fixtures.ts';
import { RoleFormScreen } from './RoleFormScreen.tsx';

function api(reply?: { status: number; body: unknown }) {
  return stubFetch((call: Call) => {
    if (call.method === 'POST' && call.url === '/api/roles') return reply ?? { status: 201, body: detail({ slug: 'acme-em', company: 'Acme' }) };
    if (call.method === 'GET' && call.url === '/api/roles/northwind-senior-em') return { body: detail({ rounds: [{ name: 'Screen', date: '2026-12-02', done: true }] }) };
    if (call.method === 'PUT' && call.url === '/api/roles/northwind-senior-em') return { body: detail() };
    return undefined;
  });
}

const location = () => screen.getByTestId('location').textContent;

describe('Add role', () => {
  it('names the missing required fields and sends nothing', async () => {
    const calls = api();
    const { user } = renderRoute('/roles/new', '/roles/new', <RoleFormScreen />);
    await user.click(screen.getByRole('button', { name: 'Save role' }));
    expect(screen.getByText('Enter the company.')).toBeInTheDocument();
    expect(screen.getByText('Choose EM or IC.')).toBeInTheDocument();
    expect(screen.getByLabelText('Company')).toHaveFocus();
    expect(calls).toEqual([]);
  });

  it('adds and removes rows, saves the role and opens its page', async () => {
    const calls = api();
    const { user } = renderRoute('/roles/new', '/roles/new', <RoleFormScreen />);
    await user.type(screen.getByLabelText('Company'), 'Acme');
    await user.type(screen.getByLabelText('Title'), 'Engineering Manager');
    await user.click(screen.getByRole('radio', { name: 'EM' }));
    await user.type(screen.getByLabelText('Their level name'), 'M2');
    await user.click(screen.getByRole('button', { name: 'Add round' }));
    await user.click(screen.getByRole('button', { name: 'Add round' }));
    await user.type(screen.getByLabelText('Round 1 name'), 'Recruiter screen');
    await user.click(screen.getByRole('button', { name: 'Remove round 2' }));
    await user.click(screen.getByRole('button', { name: 'Add person' }));
    await user.type(screen.getByLabelText('Person 1 name'), 'J. Okafor');
    await user.type(screen.getByLabelText('Job description'), 'Lead two teams.');
    await user.click(screen.getByRole('button', { name: 'Save role' }));
    expect(calls[0]).toMatchObject({
      method: 'POST',
      body: { company: 'Acme', title: 'Engineering Manager', track: 'em', levelName: 'M2', rounds: [{ name: 'Recruiter screen', date: '', done: false }], contacts: [{ name: 'J. Okafor', relation: '', email: '' }], jobDescription: 'Lead two teams.' },
    });
    await waitFor(() => expect(location()).toBe('/roles/acme-em'));
  });

  it('shows server field errors next to their fields', async () => {
    api({ status: 422, body: { error: { code: 'validation_failed', message: 'Fix the highlighted fields; nothing was saved.', fields: [{ field: 'links.0.url', message: 'Use a web address starting with http:// or https://.' }] } } });
    const { user } = renderRoute('/roles/new', '/roles/new', <RoleFormScreen />);
    await user.type(screen.getByLabelText('Company'), 'Acme');
    await user.type(screen.getByLabelText('Title'), 'EM');
    await user.click(screen.getByRole('radio', { name: 'IC' }));
    await user.click(screen.getByRole('button', { name: 'Add link' }));
    await user.type(screen.getByLabelText('Link 1 label'), 'Posting');
    await user.type(screen.getByLabelText('Link 1 address'), 'ftp://x');
    await user.click(screen.getByRole('button', { name: 'Save role' }));
    expect(await screen.findByText('Use a web address starting with http:// or https://.')).toBeInTheDocument();
    expect(screen.getByLabelText('Link 1 address')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Fix the highlighted fields; nothing was saved.');
  });
});

describe('Edit role', () => {
  it('fills the form from the role and saves with PUT', async () => {
    const calls = api();
    const { user } = renderRoute('/roles/northwind-senior-em/edit', '/roles/:slug/edit', <RoleFormScreen />);
    expect(await screen.findByLabelText('Company')).toHaveValue('Northwind Robotics');
    expect(screen.getByRole('heading', { level: 1, name: 'Edit role' })).toBeInTheDocument();
    const round = screen.getByRole('group', { name: 'Round 1' });
    expect(within(round).getByLabelText('Round 1 name')).toHaveValue('Screen');
    expect(within(round).getByRole('checkbox', { name: 'Done' })).toBeChecked();
    await user.clear(screen.getByLabelText('Title'));
    await user.type(screen.getByLabelText('Title'), 'Director');
    await user.click(screen.getByRole('button', { name: 'Save role' }));
    expect(calls.at(-1)).toMatchObject({ method: 'PUT', body: { title: 'Director', rounds: [{ name: 'Screen', date: '2026-12-02', done: true }] } });
    await waitFor(() => expect(location()).toBe('/roles/northwind-senior-em'));
  });
});
