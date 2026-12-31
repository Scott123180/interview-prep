import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { type Call, type Reply, renderRoute, stubFetch } from '../test/fakeApi.tsx';
import { CoachScreen } from './CoachScreen.tsx';
import { coachHome, conversation, proposal, summary } from './fixtures.ts';
import { ttsView } from '../speech/fixtures.ts';

function api(writes: (call: Call) => Reply | undefined = () => undefined, home = coachHome()) {
  return stubFetch((call) => {
    if (call.url === '/api/coach') return { body: home };
    if (call.url === '/api/coach/context') return { body: summary(writes(call)?.body as never) };
    return writes(call);
  });
}

const open = (path = '/coach') => renderRoute(path, '/coach/:id?', <CoachScreen />);
const OFF = { plan: false, roles: null, sessions: false, inbox: false, stories: false };

describe('Coach', () => {
  it('shows the modes, what the coach can see, and who it runs on', async () => {
    const calls = api((call) => (call.url === '/api/coach/context' ? { body: { line: 'Sent with your next message: prep plan (week 1 of 2).', text: '## Prep plan\nToday' } } : undefined));
    const { user } = open();
    const modes = await screen.findByRole('radiogroup', { name: 'Mode' });
    expect(screen.getByRole('heading', { level: 1, name: 'Coach' })).toBeInTheDocument();
    expect(within(modes).getAllByRole('radio').map((r) => r.textContent)).toEqual(['Ask anything', 'Weekly check-in', 'Debrief a session', 'Prep a question', 'Offers and negotiation']);
    expect(within(modes).getByRole('radio', { name: 'Ask anything' })).toHaveAttribute('aria-checked', 'true');
    const panel = screen.getByRole('complementary', { name: 'The coach can see' });
    expect(within(panel).getByRole('checkbox', { name: 'Prep plan' })).toBeChecked();
    expect(within(panel).getByRole('checkbox', { name: 'Inbox items' })).not.toBeChecked();
    expect(within(panel).getByRole('checkbox', { name: 'Story bank' })).toBeChecked();
    expect(within(panel).getByRole('checkbox', { name: 'Offers and priorities' })).not.toBeChecked();
    expect(within(within(panel).getByRole('group', { name: 'Which roles' })).getByRole('checkbox', { name: 'Northwind Robotics · Senior EM' })).toBeChecked();
    expect(await within(panel).findByText('Sent with your next message: prep plan (week 1 of 2).')).toBeInTheDocument();
    expect(within(panel).getByText('See exactly what is sent')).toBeInTheDocument();
    expect(within(panel).getByText(/Coach runs on the fake provider · fake-model · medium effort/)).toBeInTheDocument();
    await user.click(within(panel).getByRole('checkbox', { name: 'Roles' }));
    expect(calls.filter((c) => c.url === '/api/coach/context').at(-1)!.body).toMatchObject({ mode: 'ask', sources: { plan: true, roles: null, sessions: true, inbox: false, stories: true } });
  });

  it('sends your message, streams the reply and opens the saved conversation', async () => {
    const view = conversation();
    const calls = api((call) => (call.url === '/api/coach/conversations' ? { lines: [{ type: 'conversation', conversation: { ...view, messages: view.messages.slice(0, 1), busy: true } }, { type: 'text', text: 'Stories ' }, { type: 'text', text: 'first.' }, { type: 'done', conversation: view }] } : undefined));
    const { user } = open();
    const panel = await screen.findByRole('complementary', { name: 'The coach can see' });
    for (const name of ['Prep plan', 'Roles', 'Recent sessions and reports', 'Story bank']) await user.click(within(panel).getByRole('checkbox', { name }));
    await user.type(screen.getByLabelText('Message the coach'), 'How should I plan?');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    const log = await screen.findByRole('log', { name: 'Conversation' });
    expect(await within(log).findByText('Stories first.')).toBeInTheDocument();
    expect(calls.find((c) => c.url === '/api/coach/conversations')!.body).toEqual({ mode: 'ask', subject: null, sources: OFF, message: 'How should I plan?' });
    expect(screen.getByTestId('location')).toHaveTextContent(`/coach/${view.id}`);
  });

  it('offers Read aloud on finished coach replies only when voices are available (017)', async () => {
    const view = conversation();
    api((call) => {
      if (call.url === '/api/settings/tts') return { body: ttsView() };
      if (call.method === 'GET' && call.url === `/api/coach/conversations/${view.id}`) return { body: view };
      return undefined;
    });
    open(`/coach/${view.id}`);
    const log = await screen.findByRole('log', { name: 'Conversation' });
    expect(await within(log).findByRole('button', { name: 'Read this reply aloud' })).toBeInTheDocument();
    expect(within(log).getAllByRole('button', { name: 'Read this reply aloud' })).toHaveLength(1);
  });

  it('applies a proposal with its preview basis, then offers Undo', async () => {
    const pending = conversation({ proposals: [proposal()] });
    const calls = api((call) => {
      if (call.method === 'GET' && call.url === `/api/coach/conversations/${pending.id}`) return { body: pending };
      if (call.url.endsWith('/proposals/c1/apply')) return { body: conversation({ proposals: [proposal({ state: 'applied', change: 'p3', preview: null })] }) };
      if (call.url.endsWith('/proposals/c1/undo')) return { body: conversation({ proposals: [proposal({ state: 'undone', change: 'p3', preview: null })] }) };
      return undefined;
    });
    const { user } = open(`/coach/${pending.id}`);
    const card = await screen.findByRole('region', { name: 'Proposed plan change' });
    expect(within(card).getByRole('region', { name: 'What “Lighter week 2” changes' })).toBeInTheDocument();
    await user.click(within(card).getByRole('button', { name: 'Apply' }));
    // The last POST: a late conversation-list refresh (GET /api/coach) may land after the click.
    expect(calls.filter((c) => c.method === 'POST').at(-1)).toEqual({ method: 'POST', url: `/api/coach/conversations/${pending.id}/proposals/c1/apply`, body: { basis: '0123456789abcdef' } });
    expect(await screen.findByText('Applied. Undo any time from What changed.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Applied, then undone.')).toBeInTheDocument();
  });

  it('explains a stale Apply and shows the fresh preview', async () => {
    const pending = conversation({ proposals: [proposal()] });
    let reads = 0;
    api((call) => {
      if (call.method === 'GET' && call.url.startsWith('/api/coach/conversations/')) return { body: reads++ === 0 ? pending : conversation({ proposals: [proposal({ summary: 'Fresh' })] }) };
      if (call.url.endsWith('/apply')) return { status: 409, body: { error: { code: 'stale', message: 'Your plan changed since this preview. Look at the new preview before you apply.' } } };
      return undefined;
    });
    const { user } = open(`/coach/${pending.id}`);
    await user.click(await screen.findByRole('button', { name: 'Apply' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Your plan changed since this preview.');
    expect(await screen.findByRole('region', { name: 'What “Fresh” changes' })).toBeInTheDocument();
  });

  it('shows an unreadable proposal and a failed reply with Try again', async () => {
    const failed = conversation({ messages: [...conversation().messages, { who: 'you', at: '2026-12-22T10:01:00.000Z', text: 'And?', stopped: false }], proposals: [proposal({ state: 'invalid', problem: 'The coach suggested a plan change, but it could not be read.', preview: null })], failure: { kind: 'timeout', message: 'The coach took too long.' }, canRetry: true });
    const calls = api((call) => (call.method === 'GET' && call.url.startsWith('/api/coach/conversations/') ? { body: failed } : call.url.endsWith('/retry') ? { lines: [{ type: 'conversation', conversation: failed }, { type: 'done', conversation: conversation() }] } : undefined));
    const { user } = open(`/coach/${failed.id}`);
    expect(await screen.findByText('The coach suggested a plan change, but it could not be read.')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('The coach took too long.');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(calls.some((c) => c.method === 'POST' && c.url === `/api/coach/conversations/${failed.id}/retry`)).toBe(true);
    expect(await screen.findByText('Stories first.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows Stop while a reply streams', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const view = conversation();
    const calls = api((call) => {
      if (call.method === 'GET' && call.url === `/api/coach/conversations/${view.id}`) return { body: view };
      if (call.url.endsWith('/messages')) return { lines: [{ type: 'conversation', conversation: view }, { type: 'done', conversation: view }], gate };
      if (call.url.endsWith('/stop')) {
        release();
        return { body: { stopped: true } };
      }
      return undefined;
    });
    const { user } = open(`/coach/${view.id}`);
    await screen.findByText('Stories first.');
    await user.type(screen.getByLabelText('Message the coach'), 'More');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await user.click(await screen.findByRole('button', { name: 'Stop the reply' }));
    expect(calls.some((c) => c.url.endsWith('/stop'))).toBe(true);
    expect(await screen.findByRole('button', { name: 'Send' })).toBeInTheDocument();
  });

  it('asks for the session of a new debrief and prefills a check-in from the catch-up screen', async () => {
    api();
    const { user } = open('/coach?mode=debrief');
    await user.selectOptions(await screen.findByLabelText('Session to debrief'), '2026-12-09-behavioral-hiring-manager');
    expect(await screen.findByText('Debrief: Behavioral mock — Dec 9, 2026')).toBeInTheDocument();
    // The session's role is the only role ticked by default (D-220).
    expect(within(screen.getByRole('group', { name: 'Which roles' })).getByRole('checkbox', { name: 'Northwind Robotics · Senior EM' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: 'Weekly check-in' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/coach?mode=check-in');
  });

  it('prefills the check-in starter when opened from the catch-up screen', async () => {
    api();
    open('/coach?mode=check-in&from=catch-up');
    expect(await screen.findByLabelText('Message the coach')).toHaveValue("I'm behind on my plan. Can we talk through the catch-up options?");
  });

  it('lists conversations and deletes one after confirming', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const calls = api((call) => (call.method === 'DELETE' ? { body: { deleted: 'x' } } : undefined), coachHome({ conversations: [{ id: 'x', file: '/lib/coach/x.md', mode: 'ask', title: 'Old chat', created: '2026-12-20T10:00:00.000Z', updated: '2026-12-20T10:00:00.000Z', issue: null }] }));
    const { user } = open();
    const list = await screen.findByRole('region', { name: 'Conversations' });
    expect(within(list).getByRole('link', { name: 'Old chat' })).toHaveAttribute('href', '/coach/x');
    await user.click(within(list).getByRole('button', { name: 'Delete Old chat' }));
    expect(window.confirm).toHaveBeenCalledWith('Delete this conversation? Its file is removed.');
    expect(calls.some((c) => c.method === 'DELETE' && c.url === '/api/coach/conversations/x')).toBe(true);
  });

  it('asks for a library folder first', async () => {
    api(undefined, coachHome({ library: false }));
    open();
    expect(await screen.findByText(/Choose a library folder in Settings first/)).toBeInTheDocument();
    expect(screen.getByLabelText('Message the coach')).toBeDisabled();
  });

  it('opens the Offers and negotiation mode about an offer with the role-play starter and the offers source on (024)', async () => {
    const calls = api((call) => (call.url === '/api/coach/conversations' ? { lines: [{ type: 'done', conversation: conversation({ mode: 'offers' }) }] } : undefined), coachHome({ offers: [{ slug: 'ferrous', label: 'Ferrous Pay · EM II' }] }));
    const { user } = open('/coach?mode=offers&offer=ferrous&from=roleplay');
    expect(await screen.findByText('Offer: Ferrous Pay · EM II')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Offers and negotiation' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByLabelText('Message the coach')).toHaveValue("Let's role-play my call with the Ferrous Pay recruiter. You play the recruiter; I'll open with my counter. Stay in character until I say \"feedback\".");
    const panel = screen.getByRole('complementary', { name: 'The coach can see' });
    expect(within(panel).getByRole('checkbox', { name: 'Offers and priorities' })).toBeChecked();
    expect(within(panel).getByRole('checkbox', { name: 'Prep plan' })).not.toBeChecked();
    expect(within(panel).getByText('Offer terms go to the fake provider with your next message.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(calls.find((c) => c.url === '/api/coach/conversations')!.body).toMatchObject({ mode: 'offers', subject: { kind: 'offer', id: 'ferrous' }, sources: { offers: true } });
  });

  it('says when the offer a conversation is about was deleted, and disables sending (024)', async () => {
    const view = conversation({ mode: 'offers', subject: { kind: 'offer', id: 'ferrous', label: 'ferrous', missing: true } });
    api((call) => (call.method === 'GET' && call.url === `/api/coach/conversations/${view.id}` ? { body: view } : undefined));
    open(`/coach/${view.id}`);
    expect(await screen.findByText('This offer was deleted.')).toBeInTheDocument();
    expect(screen.getByLabelText('Message the coach')).toBeDisabled();
  });
});
