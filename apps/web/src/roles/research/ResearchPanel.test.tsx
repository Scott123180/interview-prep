import { screen, waitFor, within } from '@testing-library/react';
import type { ResearchView } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { renderRoute, stubFetch } from '../../test/fakeApi.tsx';
import { brief, emptyResearch, researchView } from './fixtures.ts';
import { ResearchPanel } from './ResearchPanel.tsx';

const SLUG = 'northwind-senior-em';
const URL = `/api/roles/${SLUG}/research`;
const open = () => renderRoute(`/roles/${SLUG}?tab=research`, '/roles/:slug', <ResearchPanel slug={SLUG} company="Northwind Robotics" />);

function api(shown: ResearchView, replies: Record<string, ResearchView> = {}) {
  return stubFetch((call) => {
    if (call.method === 'GET' && call.url === URL) return { body: shown };
    const key = call.url.replace(`${URL}/suggestions/`, '');
    const reply = replies[`${key}:${(call.body as { action?: string } | undefined)?.action}`];
    return reply ? { body: reply } : undefined;
  });
}

describe('Research tab', () => {
  it('explains research before the first run, with the privacy line and the model', async () => {
    api(emptyResearch());
    open();
    expect(await screen.findByRole('button', { name: 'Research this company' })).toBeEnabled();
    expect(screen.getByText(/Sent to the research provider: company, role title, level and the job description text\. Nothing personal\./)).toBeInTheDocument();
    expect(screen.getByText(/Runs on Claude · claude-opus-5-5 · medium\. Takes a few minutes\. It only runs when you press the button\./)).toBeInTheDocument();
    expect(screen.getByText('Saved to roles/northwind-senior-em/research/.')).toBeInTheDocument();
  });

  it('shows the run in progress, then the brief', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const calls = stubFetch((call) => {
      if (call.method === 'GET') return { body: emptyResearch() };
      return { lines: [{ type: 'started', startedAt: new Date().toISOString() }, { type: 'done', research: researchView() }], gate };
    });
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Research this company' }));
    expect(await screen.findByText(/Researching Northwind Robotics… 0:0\d/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Researching…' })).toBeDisabled();
    release();
    expect(await screen.findByRole('region', { name: 'Research summary' })).toBeInTheDocument();
    expect(calls.filter((c) => c.method === 'POST').map((c) => c.url)).toEqual([URL]);
  });

  it('shows the brief: summary, sections and citations that open outside the app', async () => {
    api(researchView({ brief: brief({ ageDays: 34, stale: true, dropped: 2 }) }));
    open();
    const summary = await screen.findByRole('region', { name: 'Research summary' });
    expect(summary).toHaveTextContent('5 sections · 3 sources · researched Dec 22');
    expect(summary).toHaveTextContent('Researched 34 days ago');
    expect(within(summary).getByText('Stale')).toBeInTheDocument();
    expect(summary).toHaveTextContent('By Claude · claude-opus-5-5 · medium');
    expect(summary).toHaveTextContent('2 findings without a source were left out.');
    expect(within(summary).getByRole('button', { name: 'Refresh' })).toBeEnabled();

    const culture = screen.getByRole('region', { name: 'Engineering culture and stack' });
    expect(culture).toHaveTextContent('Safety reviews before every fleet rollout.');
    const link = within(culture).getByRole('link', { name: 'Source 2: Our values' });
    expect(link).toHaveAttribute('href', 'https://northwind.example/careers/values');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
    expect(culture).toHaveTextContent('2 sources');
    expect(screen.getByRole('region', { name: 'Recent news' })).toHaveTextContent('Nothing found with a source.');
  });

  it('says when the role was researched under another company name', async () => {
    api(researchView({ brief: brief({ company: 'Northwind Inc' }) }));
    open();
    expect(await screen.findByText('Researched as Northwind Inc.')).toBeInTheDocument();
  });

  it('shows a failure with Try again, keeping the earlier brief', async () => {
    api(researchView({ failure: { kind: 'timeout', message: 'Research took too long.' } }));
    open();
    expect(await screen.findByRole('alert')).toHaveTextContent('Research took too long.');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
    expect(screen.getByRole('region', { name: 'Research summary' })).toBeInTheDocument();
  });

  it('names the file and field of an invalid brief', async () => {
    api(emptyResearch({ state: 'invalid', issue: { file: '/l/roles/x/research/2026-12-01-brief.md', field: 'title', message: 'Required' } }));
    open();
    expect(await screen.findByRole('alert')).toHaveTextContent('Fix /l/roles/x/research/2026-12-01-brief.md first: title: Required');
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeEnabled();
  });
});

describe('Research suggestions', () => {
  const accepted = (kind: 'values' | 'persona' | 'questions') => {
    const b = brief();
    return researchView({ brief: { ...b, suggestions: { ...b.suggestions, [kind]: { ...b.suggestions[kind]!, state: 'accepted', ...(kind === 'questions' ? { collection: 'reported-northwind-robotics' } : {}), ...(kind === 'persona' ? { file: 'personas/x.md' } : {}) } } } });
  };
  const dismissed = (kind: 'values' | 'level') => {
    const b = brief();
    return researchView({ brief: { ...b, suggestions: { ...b.suggestions, [kind]: { ...b.suggestions[kind]!, state: 'dismissed' } } } });
  };

  it('adds the company values to grading and removes them again', async () => {
    const calls = api(researchView(), { 'values:accept': accepted('values'), 'values:remove': researchView() });
    const { user } = open();
    const card = await screen.findByRole('region', { name: 'Company values' });
    expect(card).toHaveTextContent('Safety first — Stop the line when unsafe.');
    await user.click(within(card).getByRole('button', { name: 'Add to grading' }));
    expect(await within(card).findByText('Added to behavioral grading for this role ✓')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Values added to grading.');
    await user.click(within(card).getByRole('button', { name: 'Remove from grading' }));
    expect(await within(card).findByRole('button', { name: 'Add to grading' })).toBeInTheDocument();
    expect(calls.filter((c) => c.method === 'PUT').map((c) => [c.url, c.body])).toEqual([[`${URL}/suggestions/values`, { action: 'accept' }], [`${URL}/suggestions/values`, { action: 'remove' }]]);
  });

  it('shows the values grading uses now and removes them when the brief no longer has them accepted', async () => {
    const inUse = { ...researchView(), values: [{ name: 'Old value', sources: ['https://x.example/v'] }] };
    const calls = api(inUse, { 'values:remove': researchView() });
    const { user } = open();
    const card = await screen.findByRole('region', { name: 'Company values' });
    expect(card).toHaveTextContent('Grading uses now: Old value');
    await user.click(within(card).getByRole('button', { name: 'Remove from grading' }));
    await waitFor(() => expect(within(card).queryByText(/Grading uses now/)).not.toBeInTheDocument());
    expect(calls.filter((c) => c.method === 'PUT').at(-1)).toMatchObject({ body: { action: 'remove' } });
  });

  it('dismisses a suggestion and brings it back', async () => {
    api(researchView(), { 'values:dismiss': dismissed('values'), 'values:restore': researchView() });
    const { user } = open();
    const card = await screen.findByRole('region', { name: 'Company values' });
    await user.click(within(card).getByRole('button', { name: 'Dismiss' }));
    expect(await within(card).findByText('Dismissed')).toBeInTheDocument();
    await user.click(within(card).getByRole('button', { name: 'Undo dismiss' }));
    expect(await within(card).findByRole('button', { name: 'Add to grading' })).toBeInTheDocument();
  });

  it('adds the persona to practice for this role', async () => {
    api(researchView(), { 'persona:accept': accepted('persona') });
    const { user } = open();
    const card = await screen.findByRole('region', { name: 'Interviewer persona' });
    expect(card).toHaveTextContent('Safety-minded hiring manager');
    expect(card).toHaveTextContent('medium pushback');
    await user.click(within(card).getByRole('button', { name: 'Add persona' }));
    expect(await within(card).findByText('Added to practice for this role ✓')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'Practice for Northwind Robotics' })).toHaveAttribute('href', `/practice?role=${SLUG}`);
  });

  it('sends reported questions to the import review, then links the collection', async () => {
    api(researchView());
    open();
    const card = await screen.findByRole('region', { name: 'Reported questions' });
    expect(within(card).getAllByText('Unverified')).toHaveLength(1);
    expect(within(card).getByRole('link', { name: 'Review questions' })).toHaveAttribute('href', `/question-bank/import?research=${SLUG}`);
  });

  it('links the collection once the questions were added', async () => {
    api(accepted('questions'));
    open();
    const card = await screen.findByRole('region', { name: 'Reported questions' });
    expect(within(card).getByRole('link', { name: 'Added to Reported: Northwind Robotics' })).toHaveAttribute('href', '/question-bank?tab=collections&collection=reported-northwind-robotics');
  });

  it('shows level and process hints as never applied automatically', async () => {
    api(researchView(), { 'level:dismiss': dismissed('level') });
    const { user } = open();
    const level = await screen.findByRole('region', { name: 'Level hint' });
    expect(level).toHaveTextContent('Senior EMs lead two or three teams.');
    expect(level).toHaveTextContent('Never applied automatically. Change the level or rounds on Overview.');
    await user.click(within(level).getByRole('button', { name: 'Dismiss' }));
    await waitFor(() => expect(within(level).getByRole('button', { name: 'Undo dismiss' })).toBeInTheDocument());
  });
});
