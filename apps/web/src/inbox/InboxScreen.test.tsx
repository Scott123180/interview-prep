import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { InboxView } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { type Call, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { change, EXTRACTED, item, suggestion, view } from './fixtures.ts';
import { InboxScreen } from './InboxScreen.tsx';

function api(shown: InboxView, replies: Record<string, (call: Call) => { status?: number; body: unknown }> = {}) {
  return stubFetch((call) => {
    if (call.method === 'GET' && call.url === '/api/inbox') return { body: shown };
    const reply = replies[`${call.method} ${call.url}`];
    return reply ? reply(call) : undefined;
  });
}

const open = () => renderRoute('/inbox', '/inbox', <InboxScreen />);
const waiting = () => screen.findByRole('region', { name: 'Needs your OK' });
const status = () => screen.getByRole('status');
const ID = '2026-12-21-hi-sam';
const base = `/api/inbox/items/${ID}`;

describe('Inbox screen', () => {
  it('shows the add panel with the watch folder and where Extract sends text', async () => {
    api(view());
    open();
    const add = await screen.findByRole('region', { name: 'Add to inbox' });
    expect(within(add).getByRole('region', { name: 'Drop files here' })).toHaveTextContent('Drop .txt, .md, .eml or .pdf files');
    expect(add).toHaveTextContent('Watch folder: /lib/inbox');
    expect(add).toHaveTextContent("Extract sends an item's text to Claude (claude-opus-5-5, low effort). Nothing is sent until you press Extract.");
    expect(within(add).getByRole('button', { name: 'Add' })).toBeDisabled();
    expect(within(add).getByRole('button', { name: 'Add' })).toHaveClass('button-primary');
    expect(within(await waiting()).getByText(/Nothing waiting/)).toBeInTheDocument();
  });

  it('says to choose a library first', async () => {
    api(view({ library: false, folder: null }));
    open();
    expect(await screen.findByText(/Choose a library folder in Settings to use the inbox/)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Add to inbox' })).toBeNull();
  });

  it('adds pasted text without extracting it', async () => {
    const calls = api(view(), { [`POST /api/inbox/items`]: () => ({ status: 201, body: view({ items: [item()] }) }) });
    const { user } = open();
    await user.type(await screen.findByRole('textbox', { name: 'Paste text' }), 'Hi Sam');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(await within(await waiting()).findByRole('article', { name: 'Hi Sam, Dana Ruiz' })).toHaveTextContent('Pasted · Dec 21');
    expect(calls.filter((c) => c.method === 'POST')).toEqual([{ method: 'POST', url: '/api/inbox/items', body: { kind: 'paste', text: 'Hi Sam' } }]);
    expect(status()).toHaveTextContent('Added the pasted text. Press Extract suggestions to read it.');
    expect(screen.getByRole('textbox', { name: 'Paste text' })).toHaveValue('');
  });

  it('sends dropped files as text', async () => {
    const calls = api(view(), { [`POST /api/inbox/items`]: () => ({ status: 201, body: view({ items: [item()] }) }) });
    open();
    const zone = (await screen.findAllByRole('region', { name: 'Drop files here' }))[0]!;
    fireEvent.drop(zone, { dataTransfer: { files: [new File(['Notes'], 'notes.txt', { type: 'text/plain' })] } });
    await waitFor(() => expect(calls.some((c) => c.method === 'POST')).toBe(true));
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ kind: 'file', name: 'notes.txt', text: 'Notes' });
  });

  it('extracts on press and lists the suggestions with their quotes, then applies one', async () => {
    const extracted = item({ role: 'larkspur', roleQuote: 'Recruiter at Larkspur', extraction: { ...EXTRACTED, dropped: 2 }, suggestions: [suggestion({ kind: 'stage', stage: 'screening' })] });
    const applied = item({ ...extracted, suggestions: [suggestion({ kind: 'stage', stage: 'screening' }, { state: 'applied', change: 'c1' })] });
    const calls = api(view({ items: [item()] }), {
      [`POST ${base}/extract`]: () => ({ body: view({ items: [extracted] }) }),
      [`POST ${base}/suggestions/s1/apply`]: () => ({ body: view({ items: [applied], changes: [change()] }) }),
    });
    const { user } = open();
    const card = await within(await waiting()).findByRole('article', { name: 'Hi Sam, Dana Ruiz' });
    await user.click(within(card).getByRole('button', { name: 'Extract suggestions' }));
    const list = await within(card).findByRole('list', { name: 'Suggestions' });
    expect(within(list).getByText('Move to Screening')).toBeInTheDocument();
    expect(within(list).getByText('move you to the screening stage')).toBeInTheDocument();
    expect(card).toHaveTextContent('2 suggestions were left out because their quotes are not in the text.');
    expect(within(card).getByRole('combobox', { name: 'About' })).toHaveValue('larkspur');
    await user.click(within(list).getByRole('button', { name: 'Apply' }));
    expect(await within(list).findByText('Applied')).toBeInTheDocument();
    expect(status()).toHaveTextContent('Applied: Move to Screening.');
    expect(calls.find((c) => c.url.endsWith('/apply'))?.body).toEqual({});
    expect(within(screen.getByRole('region', { name: 'Recent changes' })).getByText('Moved Larkspur to Screening')).toBeInTheDocument();
  });

  it('shows a failed extraction with Try again and changes nothing', async () => {
    api(view({ items: [item()] }), { [`POST ${base}/extract`]: () => ({ status: 502, body: { error: { code: 'ai_failed', message: 'The claude CLI is not installed.' } } }) });
    const { user } = open();
    const card = await within(await waiting()).findByRole('article', { name: 'Hi Sam, Dana Ruiz' });
    await user.click(within(card).getByRole('button', { name: 'Extract suggestions' }));
    expect(await within(card).findByRole('alert')).toHaveTextContent('The claude CLI is not installed.');
    expect(within(card).getByRole('button', { name: 'Try again' })).toBeEnabled();
  });

  it('asks before replacing pending suggestions', async () => {
    const calls = api(view({ items: [item({ extraction: EXTRACTED, suggestions: [suggestion({ kind: 'note', text: 'n' })] })] }));
    const { user } = open();
    const card = await within(await waiting()).findByRole('article', { name: 'Hi Sam, Dana Ruiz' });
    await user.click(within(card).getByRole('button', { name: 'Extract again' }));
    expect(within(card).getByText('Replace pending suggestions?')).toBeInTheDocument();
    await user.click(within(card).getByRole('button', { name: 'Cancel' }));
    expect(calls.filter((c) => c.method === 'POST')).toEqual([]);
  });

  it('disables role changes until the item has a role, and offers Create role and Review questions', async () => {
    const questions = suggestion({ kind: 'questions', questions: [{ text: 'a', quote: 'a', category: null, subcategory: null, tags: [] }, { text: 'b', quote: 'b', category: null, subcategory: null, tags: [] }] }, { id: 's3' });
    api(view({ items: [item({ extraction: EXTRACTED, suggestions: [
      suggestion({ kind: 'new-role', company: 'Kestrel Health', title: 'Staff Software Engineer', track: 'ic', levelName: 'L6', jobDescription: true }),
      suggestion({ kind: 'contact', name: 'Dana Ruiz', relation: 'Recruiter', email: null }, { id: 's2' }),
      questions,
      suggestion({ kind: 'offer', levelName: null, currency: null, base: 230000, bonusPercent: null, equityKind: null, equityValue: null, equityShares: null, equityPercent: null, strike: null, vestingYears: null, cliffMonths: null, signOn: null, teamName: null, teamSize: null, decideBy: null }, { id: 's4' }),
    ] })] }));
    open();
    const list = await within(await waiting()).findByRole('list', { name: 'Suggestions' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows[3]).toHaveTextContent('Create the role or pick one first.');
    expect(within(rows[3]!).getByRole('button', { name: 'Apply' })).toBeDisabled();
    expect(within(rows[0]!).getByRole('button', { name: 'Create role' })).toBeEnabled();
    expect(rows[1]).toHaveTextContent('Create the role or pick one first.');
    expect(within(rows[1]!).getByRole('button', { name: 'Apply' })).toBeDisabled();
    expect(within(rows[2]!).getByRole('link', { name: 'Review 2 questions' })).toHaveAttribute('href', `/question-bank/import?inbox=${ID}&suggestion=s3`);
  });

  it('edits a suggestion, checks the fields, and applies the edited values', async () => {
    const calls = api(view({ items: [item({ role: 'larkspur', extraction: EXTRACTED, suggestions: [suggestion({ kind: 'contact', name: 'Dana Ruiz', relation: null, email: null })] })] }), {
      [`POST ${base}/suggestions/s1/apply`]: () => ({ body: view() }),
    });
    const { user } = open();
    const list = await within(await waiting()).findByRole('list', { name: 'Suggestions' });
    await user.click(within(list).getByRole('button', { name: 'Edit' }));
    await user.type(within(list).getByRole('textbox', { name: 'Email' }), 'nope');
    await user.click(within(list).getByRole('button', { name: 'Apply' }));
    expect(within(list).getByText('Use an email address like name@example.com.')).toBeInTheDocument();
    await user.clear(within(list).getByRole('textbox', { name: 'Email' }));
    await user.type(within(list).getByRole('textbox', { name: 'Relation' }), 'Recruiter');
    await user.click(within(list).getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(calls.find((c) => c.url.endsWith('/apply'))?.body).toEqual({ edit: { name: 'Dana Ruiz', relation: 'Recruiter', email: null } }));
  });

  it('undoes a change and shows refusals in the status line', async () => {
    const calls = api(view({ changes: [change(), change({ id: 'c0', summary: 'Contact added: Dana', undoneAt: '2026-12-21T10:03:00.000Z' })] }), {
      'POST /api/inbox/changes/c1/undo': () => ({ status: 409, body: { error: { code: 'changed_since', message: 'The role has changed since. Edit the role by hand instead.' } } }),
    });
    const { user } = open();
    const changes = await screen.findByRole('region', { name: 'Recent changes' });
    expect(within(changes).getByText('Undone')).toBeInTheDocument();
    await user.click(within(changes).getByRole('button', { name: 'Undo Moved Larkspur to Screening' }));
    expect(await screen.findByText('The role has changed since. Edit the role by hand instead.')).toBeInTheDocument();
    expect(calls.at(-1)).toMatchObject({ method: 'POST', url: '/api/inbox/changes/c1/undo' });
  });

  it('has one primary action: Add when nothing waits, else the first item\'s Extract or Apply', async () => {
    api(view({ items: [
      item({ id: 'a', title: 'First', received: '2026-12-21T11:00:00.000Z', role: 'larkspur', extraction: EXTRACTED, suggestions: [suggestion({ kind: 'stage', stage: 'screening' })] }),
      item({ id: 'b', title: 'Second' }),
    ] }));
    open();
    await within(await waiting()).findByRole('article', { name: 'First' });
    const primaries = document.querySelectorAll('.button-primary');
    expect([...primaries].map((b) => b.textContent)).toEqual(['Apply']);
  });

  it('lists done and dismissed items with Restore, and file problems', async () => {
    api(view({ items: [item({ status: 'dismissed' }), item({ id: 'b', title: 'HM call notes', status: 'processed', source: 'watch', fileName: 'notes.txt' })], issues: [{ file: 'inbox/bad.md', field: 'source', message: 'Invalid option' }] }));
    open();
    const done = await screen.findByRole('region', { name: 'Done' });
    expect(within(done).getByText('Dismissed')).toBeInTheDocument();
    expect(within(done).getByRole('button', { name: 'Restore Hi Sam, Dana Ruiz' })).toBeInTheDocument();
    expect(done).toHaveTextContent('Watch folder · notes.txt · Dec 21');
    expect(screen.getByRole('region', { name: 'Inbox problems' })).toHaveTextContent('inbox/bad.md: source: Invalid option');
  });
});
