import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RoleDetail } from '@interview-prep/shared';
import { detail, summary } from '../roles/fixtures.ts';
import { question, sessionView } from './fixtures.ts';
import { picksView } from '../picks/fixtures.ts';
import { PracticeScreen } from './PracticeScreen.tsx';
import { noVoiceView, ttsView } from '../speech/fixtures.ts';
import { renderAt, stubApi } from './testing.tsx';

afterEach(() => vi.unstubAllGlobals());

const open = (path: Parameters<typeof renderAt>[0] = '/practice') => renderAt(path, '/practice', <PracticeScreen />);
const radio = (name: RegExp | string) => screen.getByRole('radio', { name });

describe('Practice screen', () => {
  it("opens on Coach's pick with the pick and alternates when a plan exists", async () => {
    stubApi(undefined, { '/api/picks': picksView() });
    open();

    expect(await screen.findByRole('tab', { name: "Coach's pick" })).toHaveAttribute('aria-selected', 'true');
    const list = screen.getByRole('list', { name: 'Recommendations' });
    const cards = within(list).getAllByRole('listitem').filter((li) => li.parentElement === list);
    expect(cards).toHaveLength(3);
    expect(cards[0]).toHaveTextContent('Recommended');
    expect(cards[0]).toHaveTextContent('From your plan');
    expect(cards[0]).toHaveTextContent('Why: Reason for item:i1.');
    expect(within(cards[0]!).getByRole('link', { name: 'Start: Pitch run' })).toHaveAttribute('href', '/practice?role=kestrel&round=&type=behavioral');
    expect(within(cards[2]!).getByRole('link', { name: 'Start: A question' })).not.toHaveClass('button-primary');
  });

  it('opens Solve problems on ?tab=solve, and All options › Coding offers Solo practice on the chosen pattern (036)', async () => {
    stubApi(undefined, { '/api/picks': picksView(), '/api/solo/problems': { library: true, level: null, patterns: [], problems: [] } });
    const { user } = open('/practice?tab=solve');
    expect(await screen.findByRole('tab', { name: 'Solve problems' })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText(/No coding problems with tests yet/)).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'All options' }));
    await user.click(await screen.findByRole('radio', { name: /^Coding/ }));
    const mode = screen.getByRole('group', { name: 'Coding mode' });
    await user.click(within(mode).getByRole('link', { name: 'Solo practice: no interviewer →' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/practice?tab=solve');
    expect(await screen.findByRole('tab', { name: 'Solve problems' })).toHaveAttribute('aria-selected', 'true');
  });

  it("a pick's Start on the Coach's pick tab opens All options prefilled", async () => {
    stubApi(undefined, { '/api/picks': picksView() });
    const { user } = open();

    await user.click(await screen.findByRole('link', { name: 'Start: Pitch run' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/practice?role=kestrel&round=&type=behavioral');
    expect(await screen.findByRole('tab', { name: 'All options' })).toHaveAttribute('aria-selected', 'true');
  });

  it('See all options shows the form prefilled from the top pick', async () => {
    const top = { ...picksView().pick!, practice: { question: 'under' } };
    stubApi(undefined, { '/api/picks': picksView({ pick: top }), '/api/questions/under': question({ id: 'under', title: 'Managing an underperformer', category: 'people-management' }) });
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'See all options' }));
    expect(screen.getByRole('tab', { name: 'All options' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('location')).toHaveTextContent('/practice?question=under');
    expect(await screen.findByText(/Managing an underperformer/)).toBeInTheDocument();
  });

  it('opens on All options without a plan, and the pick tab points to Getting started', async () => {
    stubApi(undefined, { '/api/picks': picksView({ hasPlan: false, pick: null, alternates: [] }) });
    const { user } = open();

    expect(await screen.findByRole('tab', { name: 'All options' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: "Coach's pick" }));
    expect(screen.getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/plan/start');
  });

  it('says to choose a library folder on the pick tab without one', async () => {
    stubApi(undefined, { '/api/picks': picksView({ library: false, hasPlan: false, pick: null, alternates: [] }) });
    const { user } = open();

    await user.click(await screen.findByRole('tab', { name: "Coach's pick" }));
    expect(screen.getByRole('link', { name: 'Open Settings' })).toHaveAttribute('href', '/settings');
    expect(screen.queryByRole('link', { name: 'Get started' })).toBeNull();
  });

  it('opens on All options when the address asks for it, even with a plan', async () => {
    stubApi(undefined, { '/api/picks': picksView() });
    open('/practice?tab=all');
    expect(await screen.findByRole('tab', { name: 'All options' })).toHaveAttribute('aria-selected', 'true');
  });

  it('offers the types, with the full loop (system design arrived in 020, coding in 021, the full loop in 023)', async () => {
    stubApi();
    open();

    expect(await screen.findByRole('radio', { name: /^Behavioral/ })).toBeChecked();
    expect(radio(/^System design/)).toBeEnabled();
    expect(radio(/^Coding/)).toBeEnabled();
    expect(radio(/^Full loop/)).toBeEnabled();
    expect(radio(/^Open-ended/)).toBeEnabled();
  });

  it('switches a question count to 45 minutes when System design is chosen (020)', async () => {
    stubApi();
    const { user } = open();
    await user.click(await screen.findByRole('radio', { name: '1 question' }));
    await user.click(radio(/^System design/));
    expect(screen.getByRole('radio', { name: '45 min' })).toBeChecked();
  });

  it('groups the levels by track, offers General practice, and the unavailable feedback and voice options', async () => {
    stubApi();
    open();

    const level = await screen.findByRole('group', { name: 'Level' });
    expect(within(within(level).getByRole('group', { name: 'Engineering manager' })).getByRole('radio', { name: 'Senior EM' })).toBeChecked();
    expect(radio('General')).toBeChecked();
    expect(radio(/^At the end/)).toBeChecked();
    expect(radio(/^After each answer/)).toBeEnabled();
    expect(radio(/^Live coach hints/)).toBeEnabled();
    expect(await screen.findByText(/Voice answers need speech to text/)).toBeInTheDocument();
    expect(radio(/^Typing/)).toBeChecked();
    expect(radio(/^Push to talk.*Unavailable/)).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings#speech-title');
    expect(screen.getByText(/typed answers go to the AI provider set for the Interviewer job/)).toBeInTheDocument();
  });

  it('offers notes and hints for conversation interviews, explains why not for other kinds, and sends the choice (029)', async () => {
    const { calls } = stubApi((call) => (call.method === 'POST' ? { status: 201, body: sessionView({ id: 's-9' }) } : undefined));
    const { user } = open();
    await user.click(await screen.findByRole('radio', { name: /^After each answer/ }));
    expect(screen.getByText(/Notes after each answer send the question and your answers to the provider set for the Grader job/)).toBeInTheDocument();
    expect(screen.getByText(/A coach hint sends the question, your answers so far, your draft and your stories/)).toBeInTheDocument();
    await user.click(radio(/^Coding/));
    expect(radio(/^At the end/)).toBeChecked();
    expect(radio(/^Live coach hints.*own hint ladder/)).toBeDisabled();
    await user.click(radio(/^System design/));
    expect(radio(/^After each answer.*graded at the end/)).toBeDisabled();
    await user.click(radio(/^Full loop/));
    expect(radio(/^After each answer.*full loop/)).toBeDisabled();
    await user.click(radio(/^Behavioral/));
    await user.click(radio(/^Live coach hints/));
    await user.click(screen.getByRole('button', { name: 'Start interview' }));
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({ feedback: 'hints' });
  });

  it('offers voice answers when speech to text is available, push to talk first, and sends the choice (016)', async () => {
    const stt = { testMode: true, status: { state: 'stopped', message: 'Stopped.', model: 'small', device: null, available: true }, settings: { model: 'small', device: 'auto', startAtLaunch: false, keepAudio: false }, defaults: { model: 'small', device: 'auto', startAtLaunch: false, keepAudio: false }, models: [], personalFile: '/x', configErrors: [], fillers: [] };
    const { calls } = stubApi((call) => (call.method === 'POST' ? { status: 201, body: sessionView({ id: 's-9' }) } : undefined), { '/api/settings/stt': stt });
    const { user } = open();

    await waitFor(() => expect(radio(/^Push to talk/)).toBeChecked());
    expect(screen.getByText(/Voice is transcribed on this computer; only the text you send goes to the AI provider\./)).toBeInTheDocument();
    await user.click(radio(/^Hands-free/));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Subcategory' }), 'conflict');
    await user.click(screen.getByRole('button', { name: 'Start interview' }));
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({ answerBy: 'hands-free' });
  });

  it('speaks the interviewer by default when voices are available and sends the choice (017)', async () => {
    const { calls } = stubApi((call) => (call.method === 'POST' ? { status: 201, body: sessionView({ id: 's-9' }) } : undefined), { '/api/settings/tts': ttsView() });
    const { user } = open();

    const voice = await screen.findByRole('checkbox', { name: /^Interviewer voice/ });
    await waitFor(() => expect(voice).toBeChecked());
    expect(screen.getByText(/questions are spoken aloud, made on this computer/)).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Subcategory' }), 'conflict');
    await user.click(screen.getByRole('button', { name: 'Start interview' }));
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({ interviewerVoice: true });
  });

  it('turns the interviewer voice off and disables it with the reason when voices are unavailable (017)', async () => {
    const { calls } = stubApi((call) => (call.method === 'POST' ? { status: 201, body: sessionView({ id: 's-9' }) } : undefined), { '/api/settings/tts': noVoiceView() });
    const { user } = open();

    expect(await screen.findByText(/No English voice is installed/)).toBeInTheDocument();
    const voice = screen.getByRole('checkbox', { name: /^Interviewer voice/ });
    expect(voice).not.toBeChecked();
    expect(voice).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Set up voices in Settings' })).toHaveAttribute('href', '/settings#voices-title');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Subcategory' }), 'conflict');
    await user.click(screen.getByRole('button', { name: 'Start interview' }));
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({ interviewerVoice: false });
  });

  it('offers small talk unticked with a hint, and sends it when ticked (028)', async () => {
    const { calls } = stubApi((call) => (call.method === 'POST' ? { status: 201, body: sessionView({ id: 's-9' }) } : undefined));
    const { user } = open();

    const smallTalk = await screen.findByRole('checkbox', { name: 'Start with small talk' });
    expect(smallTalk).not.toBeChecked();
    expect(screen.getByText(/warm-up chat before the first question, rated separately/)).toBeInTheDocument();
    await user.click(smallTalk);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Subcategory' }), 'conflict');
    await user.click(screen.getByRole('button', { name: 'Start interview' }));
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({ smallTalk: true });
  });

  it('disables small talk with the reason for system design and coding, and does not send it (028)', async () => {
    const { calls } = stubApi((call) => (call.method === 'POST' ? { status: 201, body: sessionView({ id: 's-9' }) } : undefined));
    const { user } = open();
    await user.click(await screen.findByRole('checkbox', { name: 'Start with small talk' }));

    await user.click(radio(/^System design/));

    const smallTalk = screen.getByRole('checkbox', { name: 'Start with small talk' });
    expect(smallTalk).toBeDisabled();
    expect(smallTalk).not.toBeChecked();
    expect(screen.getByText('Small talk is offered before behavioral, people management and open-ended interviews.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start interview' }));
    expect(calls.find((c) => c.method === 'POST')?.body).not.toHaveProperty('smallTalk');
  });

  it("sets the pushback to the persona's own when the persona changes", async () => {
    stubApi();
    const { user } = open();

    expect(await screen.findByRole('radio', { name: 'Medium' })).toBeChecked();
    await user.click(radio(/^Bar raiser/));
    expect(radio('High')).toBeChecked();
    expect(screen.getByText('Probes every claim.')).toBeInTheDocument();
  });

  it('shows a subcategory, collection or question list for the chosen source', async () => {
    stubApi();
    const { user } = open();

    expect(await screen.findByRole('combobox', { name: 'Subcategory' })).toHaveValue('');
    await user.click(radio('Collection'));
    expect(screen.getByRole('combobox', { name: 'Collection' })).toHaveValue('smart:never-practiced');
    await user.click(radio('One question'));
    expect(await screen.findByRole('combobox', { name: 'Question' })).toHaveValue('peer');
    await user.click(radio('Random'));
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('starts the interview with the chosen setup and opens the live screen', async () => {
    const { calls } = stubApi((call) => (call.method === 'POST' ? { status: 201, body: sessionView({ id: 's-9' }) } : undefined));
    const { user } = open();

    await user.click(await screen.findByRole('radio', { name: '1 question' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Subcategory' }), 'conflict');
    await user.click(screen.getByRole('button', { name: 'Start interview' }));

    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({
      type: 'behavioral', level: 'senior_em', persona: 'hiring-manager', pushback: 'medium',
      source: { kind: 'category', subcategory: 'conflict' }, length: { kind: 'questions', count: 1 }, feedback: 'end', answerBy: 'typing', interviewerVoice: false,
    });
    expect(screen.getByTestId('location')).toHaveTextContent('/live/s-9');
  });

  it('shows a refusal next to the Start button', async () => {
    stubApi((call) => (call.method === 'POST' ? { status: 422, body: { error: { code: 'validation_failed', message: 'No questions match this choice.' } } } : undefined));
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Start interview' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No questions match this choice.');
  });

  it('links to Settings when there is no library to save the session in', async () => {
    stubApi((call) => (call.method === 'POST' ? { status: 409, body: { error: { code: 'no_library', message: 'Choose a library folder in Settings before saving.' } } } : undefined));
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Start interview' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a library folder in Settings');
    expect(screen.getByRole('link', { name: 'Open Settings' })).toHaveAttribute('href', '/settings');
  });

  it('still opens the form when the linked question is gone', async () => {
    stubApi();
    open('/practice?question=gone');

    expect(await screen.findByRole('button', { name: 'Start interview' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Category' })).toBeChecked();
  });

  it('prefills one question from ?question', async () => {
    stubApi(undefined, { '/api/questions/under': question({ id: 'under', title: 'Managing an underperformer', category: 'people-management' }) });
    open('/practice?question=under');

    expect(await screen.findByRole('radio', { name: /^People management/ })).toBeChecked();
    expect(radio('One question')).toBeChecked();
    expect(await screen.findByRole('combobox', { name: 'Question' })).toHaveValue('under');
  });

  it('explains when there are no interviewer personas and disables Start', async () => {
    stubApi(undefined, { '/api/personas': { personas: [] } });
    open();

    expect(await screen.findByText(/No interviewer personas found/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start interview' })).toBeDisabled();
  });
});

describe('Practice for a role (011)', () => {
  const SLUG = 'northwind-senior-em';
  const mapping = (status: 'suggested' | 'confirmed') => ({ id: 'senior_em', status, setBy: 'ai' as const, confidence: null, rationale: null, evidence: [], forLevelName: null, at: '2026-12-01T09:00:00.000Z', confirmedAt: null });
  const rounds = [{ name: 'Onsite: people management', date: '2099-01-14', done: false }, { name: 'Bar raiser', date: null, done: false }, { name: 'Phone screen', date: '2020-01-01', done: true }];
  const northwind = (over: Partial<RoleDetail['role']> = {}) => detail({ rounds, level: mapping('confirmed'), ...over });
  const roles = {
    roles: [
      summary({ slug: SLUG, company: 'Northwind Robotics', title: 'Senior EM, Autonomy', level: { id: 'senior_em', name: 'Senior EM', status: 'confirmed' } }),
      summary({ slug: 'acme-em', company: 'Acme', title: 'Engineering Manager' }),
      summary({ slug: 'gone', company: 'Gone Inc', stage: 'closed' }),
      summary({ slug: 'old', company: 'Old Co', archived: true }),
    ],
    issues: [], library: true,
  };
  const withRoles = (role: RoleDetail = northwind(), post?: (body: unknown) => void) =>
    stubApi((call) => {
      if (call.method === 'POST') {
        post?.(call.body);
        return { status: 201, body: sessionView({ id: 's-9' }) };
      }
      return undefined;
    }, { '/api/roles': roles, [`/api/roles/${SLUG}`]: role });

  it('offers General and the active roles by company, labelled with the level or title', async () => {
    withRoles();
    open();
    const group = await screen.findByRole('group', { name: 'Practice for' });
    expect(within(group).getAllByRole('radio').map((r) => r.closest('label')?.textContent)).toEqual(['General', 'Acme · Engineering Manager', 'Northwind Robotics · Senior EM']);
    expect(radio('General')).toBeChecked();
    expect(screen.queryByRole('combobox', { name: 'Round' })).toBeNull();
  });

  it('applies the role when picked: level, the next round, the type it names, and what is sent', async () => {
    let body: unknown;
    withRoles(northwind(), (b) => (body = b));
    const { user } = open();
    await user.click(await screen.findByRole('radio', { name: 'Northwind Robotics · Senior EM' }));
    expect(await screen.findByRole('combobox', { name: 'Round' })).toHaveValue('Onsite: people management');
    expect(radio(/^People management/)).toBeChecked();
    expect(radio('Senior EM')).toBeChecked();
    expect(screen.getByText(/Sent to the interviewer: your typed answers, and this role's company, title, level, confirmed themes and round/)).toBeInTheDocument();
    await user.click(radio('EM'));
    await user.click(screen.getByRole('button', { name: 'Start interview' }));
    expect(body).toMatchObject({ type: 'people-management', level: 'em', role: { slug: SLUG, round: 'Onsite: people management' } });
  });

  it('changes the interviewer with the round, and General drops the role', async () => {
    let body: unknown;
    withRoles(northwind(), (b) => (body = b));
    const { user } = open();
    await user.click(await screen.findByRole('radio', { name: 'Northwind Robotics · Senior EM' }));
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Round' }), 'Bar raiser');
    expect(radio(/^Bar raiser/)).toBeChecked();
    expect(radio('High')).toBeChecked();
    await user.click(radio('General'));
    expect(screen.queryByRole('combobox', { name: 'Round' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Start interview' }));
    expect(body).not.toHaveProperty('role');
  });

  it('says when the level is only suggested or not set, linking to the role page', async () => {
    withRoles(northwind({ level: mapping('suggested') }));
    const { user } = open();
    await user.click(await screen.findByRole('radio', { name: 'Northwind Robotics · Senior EM' }));
    expect(await screen.findByText(/Suggested level, not confirmed/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'role page' })).toHaveAttribute('href', `/roles/${SLUG}`);
  });

  it('prefills from ?role and ?round, with the interviewer the round names', async () => {
    withRoles(northwind({ level: null }));
    open(`/practice?role=${SLUG}&round=Bar%20raiser`);
    expect(await screen.findByRole('combobox', { name: 'Round' })).toHaveValue('Bar raiser');
    expect(radio('Northwind Robotics · Senior EM')).toBeChecked();
    expect(radio(/^Bar raiser/)).toBeChecked();
    expect(screen.getByText(/No level set for this role yet/)).toBeInTheDocument();
  });

  it('keeps the type from ?type over the type the round names (plan links, 012)', async () => {
    withRoles();
    open(`/practice?role=${SLUG}&round=Onsite%3A%20people%20management&type=behavioral`);
    expect(await screen.findByRole('combobox', { name: 'Round' })).toHaveValue('Onsite: people management');
    expect(radio(/^Behavioral/)).toBeChecked();
  });

  it('preselects the type from ?type alone', async () => {
    withRoles();
    open('/practice?type=people-management');
    expect(await screen.findByRole('radio', { name: /^People management/ })).toBeChecked();
  });

  it('chooses No specific round for a round the role does not have', async () => {
    withRoles();
    open(`/practice?role=${SLUG}&round=Final`);
    expect(await screen.findByRole('combobox', { name: 'Round' })).toHaveValue('');
  });

  it('keeps an earlier setup for Practice again, dropping a round that is no longer upcoming', async () => {
    let body: unknown;
    withRoles(northwind(), (b) => (body = b));
    const earlier = { type: 'behavioral', level: 'em', persona: 'hiring-manager', pushback: 'low', source: { kind: 'category' }, length: { kind: 'questions', count: 1 }, feedback: 'end', role: { slug: SLUG, round: 'Phone screen' } };
    const { user } = open({ pathname: '/practice', state: { setup: earlier } });
    expect(await screen.findByRole('combobox', { name: 'Round' })).toHaveValue('');
    expect(radio('EM')).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Start interview' }));
    expect(body).toMatchObject({ level: 'em', pushback: 'low', role: { slug: SLUG } });
    expect((body as { role: object }).role).not.toHaveProperty('round');
  });

  it('drops the loop link of a loop round for Practice again, which runs as a single session (023)', async () => {
    let body: unknown;
    withRoles(northwind(), (b) => (body = b));
    const earlier = { type: 'behavioral', level: 'em', persona: 'hiring-manager', pushback: 'low', source: { kind: 'category' }, length: { kind: 'questions', count: 1 }, feedback: 'end', loop: { id: 'x-loop', round: 2, of: 3 } };
    const { user } = open({ pathname: '/practice', state: { setup: earlier } });
    await user.click(await screen.findByRole('button', { name: 'Start interview' }));
    await waitFor(() => expect(body).toMatchObject({ type: 'behavioral', level: 'em' }));
    expect(body).not.toHaveProperty('loop');
  });

  it('opens on General for a role that cannot be found', async () => {
    withRoles();
    open('/practice?role=nobody');
    expect(await screen.findByRole('radio', { name: 'General' })).toBeChecked();
  });
});
