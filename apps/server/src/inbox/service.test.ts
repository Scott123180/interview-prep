import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ExtractionAnswer, InboxView, TimelineEvent } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary, type Timers, type WatchSource } from '../content/index.ts';
import { createCollectionStore, createQuestionWriter } from '../questionBank/index.ts';
import { createImporter } from '../questionImport/index.ts';
import { createRoleService } from '../roles/index.ts';
import { createOfferService } from '../offers/index.ts';
import { createStoryService } from '../stories/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { INBOX_PROMPT_ID } from './extraction.ts';
import { createInbox } from './service.ts';
import { EML, makePdf } from './testing.ts';

const tempDir = useTempDir();
const NOW = Date.parse('2026-12-21T10:00:00.000Z');
const EMAIL = 'Hi Sam, I am Dana Ruiz, Recruiter at Larkspur. We would like to move you to the screening stage with a phone screen on January 6. Expect questions like: Tell me about a time you disagreed with your manager.';
const ROLE = { company: 'Larkspur Systems', title: 'Engineering Manager', track: 'em' as const, stage: 'applied' as const };
const SLUG = 'larkspur-systems-engineering-manager';

const ANSWER: ExtractionAnswer = {
  summary: 'Recruiter email booking a phone screen.',
  role: { slug: SLUG, quote: 'Recruiter at Larkspur' },
  suggestions: [
    { kind: 'stage', quote: 'move you to the screening stage', stage: 'screening' },
    { kind: 'contact', quote: 'Dana Ruiz, Recruiter', name: 'Dana Ruiz', relation: 'Recruiter', email: null },
    { kind: 'round', quote: 'a phone screen on January 6', name: 'Phone screen', date: '2027-01-06' },
    { kind: 'note', quote: 'They loved your resume', text: 'They loved the resume' },
    { kind: 'questions', quote: 'Tell me', questions: [{ text: 'Tell me about a time you disagreed with your manager.', quote: 'Tell me about a time you disagreed with your manager', category: 'behavioral', subcategory: null, tags: [] }] },
  ],
};
const JD = 'Kestrel Health is hiring a Staff Software Engineer (L6) to lead our data platform.';
const JD_ANSWER: ExtractionAnswer = {
  summary: 'Job description.',
  role: null,
  suggestions: [{ kind: 'new-role', quote: 'Staff Software Engineer (L6)', company: 'Kestrel Health', title: 'Staff Software Engineer', track: 'ic', levelName: 'L6', jobDescription: true }, { kind: 'note', quote: 'lead our data platform', text: 'Leads the data platform' }],
};

async function setup(options: { answer?: unknown; library?: boolean; watchSource?: WatchSource; timers?: Timers } = {}) {
  const dir = await tempDir();
  const libraryDir = options.library === false ? undefined : join(dir, 'library');
  if (libraryDir) await mkdir(libraryDir, { recursive: true });
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
  const answer = options.answer ?? { cases: [{ when: 'Kestrel', answer: JD_ANSWER }, { when: 'Larkspur', answer: ANSWER }] };
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: { complete: { [INBOX_PROMPT_ID]: answer } } });
  const roles = createRoleService({ content, ai, now: () => NOW });
  const writer = createQuestionWriter(content);
  const importer = createImporter({ content, writer, collections: createCollectionStore(content), ai });
  const stories = createStoryService({ content, roles, now: () => NOW });
  const inbox = createInbox({ content, ai, roles, importer, stories, now: () => NOW, watchSource: options.watchSource, timers: options.timers });
  const inboxDir = join(libraryDir ?? dir, 'inbox');
  const timeline = async (slug = SLUG): Promise<TimelineEvent[]> =>
    (await readFile(join(libraryDir!, 'roles', slug, 'timeline.jsonl'), 'utf8')).trim().split('\n').map((l) => JSON.parse(l) as TimelineEvent);
  const changes = async () => (await readFile(join(inboxDir, 'changes.jsonl'), 'utf8')).trim().split('\n').map((l) => JSON.parse(l) as Record<string, unknown>);
  return { inbox, roles, ai, libraryDir, inboxDir, timeline, changes, content };
}

async function withEmail(options: Parameters<typeof setup>[0] = {}) {
  const ctx = await setup(options);
  await ctx.roles.create(ROLE);
  const view = await ctx.inbox.add({ kind: 'paste', text: EMAIL });
  return { ...ctx, id: view.items[0]!.id };
}

const itemOf = (view: InboxView, id: string) => view.items.find((i) => i.id === id)!;
const fakeCalls = (ai: Awaited<ReturnType<typeof setup>>['ai']) => ai.fake!.calls.filter((c) => c.kind === 'complete');

describe('adding items', () => {
  it('writes a pasted item into inbox/ without calling the AI', async () => {
    const { inbox, inboxDir, ai } = await setup();
    const view = await inbox.add({ kind: 'paste', text: `\n${EMAIL}\n` });
    expect(view.items).toEqual([expect.objectContaining({ id: '2026-12-21-hi-sam-i-am-dana-ruiz-recruiter-at-larkspur-we', source: 'paste', status: 'new', extraction: null, text: EMAIL })]);
    expect(await readdir(inboxDir)).toEqual([`${view.items[0]!.id}.md`]);
    expect(fakeCalls(ai)).toEqual([]);
    expect(view).toMatchObject({ library: true, folder: inboxDir, extraction: { provider: 'fake', model: 'claude-opus-5-5', effort: 'low' } });
  });

  it('reads a dropped .eml and .pdf, and refuses other files', async () => {
    const { inbox } = await setup();
    await inbox.add({ kind: 'file', name: 'larkspur.eml', text: EML });
    const view = await inbox.add({ kind: 'file', name: 'kestrel.pdf', base64: Buffer.from(makePdf(['Kestrel Health', 'Staff Software Engineer'])).toString('base64') });
    expect(view.items.map((i) => [i.title, i.source, i.fileName]).sort()).toEqual([['Phone screen with Larkspur', 'drop', 'larkspur.eml'], ['kestrel', 'drop', 'kestrel.pdf']]);
    await expect(inbox.add({ kind: 'file', name: 'offer.docx', text: 'x' })).rejects.toMatchObject({ code: 'validation_failed', status: 422 });
  });

  it('refuses to add without a library folder', async () => {
    const { inbox } = await setup({ library: false });
    await expect(inbox.add({ kind: 'paste', text: 'Hello' })).rejects.toMatchObject({ code: 'no_library' });
    expect(await inbox.view()).toMatchObject({ library: false, folder: null, items: [] });
  });
});

describe('extraction', () => {
  it('makes one extraction call and stores the checked suggestions, the role and the AI used', async () => {
    const { inbox, id } = await withEmail();
    const item = itemOf(await inbox.extract(id), id);
    expect(item.role).toBe(SLUG);
    expect(item.roleQuote).toBe('Recruiter at Larkspur');
    expect(item.suggestions.map((s) => [s.id, s.kind, s.state])).toEqual([['s1', 'stage', 'pending'], ['s2', 'contact', 'pending'], ['s3', 'round', 'pending'], ['s4', 'questions', 'pending']]);
    expect(item.extraction).toEqual({ at: '2026-12-21T10:00:00.000Z', ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'low' }, summary: 'Recruiter email booking a phone screen.', dropped: 1 });
    expect(item.status).toBe('new');
  });

  it('leaves the item file unchanged when the AI fails, with a plain message', async () => {
    const { inbox, id, inboxDir } = await withEmail({ answer: { fail: 'timeout' } });
    const before = await readFile(join(inboxDir, `${id}.md`), 'utf8');
    await expect(inbox.extract(id)).rejects.toMatchObject({ code: 'ai_failed', status: 502, message: expect.any(String) });
    expect(await readFile(join(inboxDir, `${id}.md`), 'utf8')).toBe(before);
  });

  it('refuses a second extraction of the same item while one runs', async () => {
    const { inbox, id } = await withEmail();
    const first = inbox.extract(id);
    await expect(inbox.extract(id)).rejects.toMatchObject({ code: 'busy' });
    await first;
  });

  it('extracting again keeps decided suggestions and the role, replaces pending ones and does not offer decided ones twice', async () => {
    const { inbox, id } = await withEmail();
    await inbox.extract(id);
    await inbox.apply(id, 's1');
    await inbox.dismiss(id, 's2');
    await inbox.setRole(id, null);
    await inbox.setRole(id, SLUG);
    const item = itemOf(await inbox.extract(id), id);
    expect(item.suggestions.map((s) => [s.id, s.kind, s.state])).toEqual([
      ['s1', 'stage', 'applied'], ['s2', 'contact', 'dismissed'], ['s5', 'round', 'pending'], ['s6', 'questions', 'pending'],
    ]);
    expect(item.role).toBe(SLUG);
  });
});

describe('apply', () => {
  it('applies a stage change and a contact through the role files and logs both changes', async () => {
    const { inbox, roles, id, timeline, changes } = await withEmail();
    await inbox.extract(id);
    await inbox.apply(id, 's1');
    const view = await inbox.apply(id, 's2');
    const role = (await roles.get(SLUG)).role;
    expect(role.stage).toBe('screening');
    expect(role.contacts).toEqual([{ name: 'Dana Ruiz', relation: 'Recruiter', email: null }]);
    const title = itemOf(view, id).title;
    expect((await timeline()).slice(1)).toEqual([
      { at: '2026-12-21T10:00:00.000Z', kind: 'stage', from: 'applied', to: 'screening', via: title },
      { at: '2026-12-21T10:00:00.000Z', kind: 'applied', text: 'Contact added: Dana Ruiz (Recruiter)', via: title },
    ]);
    expect(await changes()).toEqual([
      expect.objectContaining({ id: 'c1', item: id, suggestion: 's1', role: SLUG, type: 'stage', summary: 'Moved Larkspur Systems to Screening', before: 'applied', after: 'screening' }),
      expect.objectContaining({ id: 'c2', type: 'contact', before: null, after: { name: 'Dana Ruiz', relation: 'Recruiter', email: null } }),
    ]);
    expect(itemOf(view, id).suggestions.slice(0, 2).map((s) => [s.state, s.change])).toEqual([['applied', 'c1'], ['applied', 'c2']]);
    expect(view.changes.map((c) => [c.id, c.itemTitle, c.roleName])).toEqual([['c2', title, 'Larkspur Systems · Engineering Manager'], ['c1', title, 'Larkspur Systems · Engineering Manager']]);
  });

  it('applies an edited suggestion with the edited values, and refuses an invalid edit', async () => {
    const { inbox, roles, id } = await withEmail();
    await inbox.extract(id);
    await expect(inbox.apply(id, 's3', { date: 'next week' })).rejects.toMatchObject({ code: 'validation_failed', fields: [{ field: 'date', message: expect.any(String) }] });
    await inbox.apply(id, 's3', { date: '2027-01-07' });
    expect((await roles.get(SLUG)).role.rounds).toEqual([{ name: 'Phone screen', date: '2027-01-07', done: false }]);
  });

  it('refuses an applied suggestion, a suggestion without a role, and questions', async () => {
    const { inbox, id } = await withEmail();
    await inbox.extract(id);
    await inbox.apply(id, 's1');
    await expect(inbox.apply(id, 's1')).rejects.toMatchObject({ code: 'not_pending' });
    await expect(inbox.apply(id, 's4')).rejects.toMatchObject({ code: 'invalid_request' });
    await inbox.setRole(id, null);
    await expect(inbox.apply(id, 's2')).rejects.toMatchObject({ code: 'no_role', message: 'Create the role or pick one first.' });
    await expect(inbox.setRole(id, 'nobody')).rejects.toMatchObject({ code: 'validation_failed' });
  });

  it('marks the item processed once nothing is pending, and dismissed items move to done', async () => {
    const { inbox, id } = await withEmail();
    await inbox.extract(id);
    for (const sid of ['s1', 's2', 's3']) await inbox.dismiss(id, sid);
    expect(itemOf(await inbox.dismiss(id, 's4'), id).status).toBe('processed');
    expect(itemOf(await inbox.restore(id, 's4'), id).status).toBe('new');
    expect(itemOf(await inbox.setDismissed(id, true), id)).toMatchObject({ status: 'dismissed', suggestions: expect.arrayContaining([expect.objectContaining({ id: 's4', state: 'pending' })]) });
    expect(itemOf(await inbox.setDismissed(id, false), id).status).toBe('new');
  });

  it('creates a role from a job description and points the item at it', async () => {
    const { inbox, roles, timeline, changes } = await setup();
    const id = (await inbox.add({ kind: 'paste', text: JD })).items[0]!.id;
    await inbox.extract(id);
    const view = await inbox.apply(id, 's1', { title: 'Staff Engineer, Data' });
    const slug = 'kestrel-health-staff-engineer-data';
    expect((await roles.get(slug)).role).toMatchObject({ company: 'Kestrel Health', title: 'Staff Engineer, Data', track: 'ic', levelName: 'L6', stage: 'researching', jobDescription: JD });
    expect(await timeline(slug)).toEqual([{ at: '2026-12-21T10:00:00.000Z', kind: 'created', stage: 'researching', via: itemOf(view, id).title }]);
    expect(itemOf(view, id).role).toBe(slug);
    expect((await changes())[0]).toMatchObject({ type: 'new-role', role: slug, summary: 'Created role Kestrel Health · Staff Engineer, Data', after: { slug } });
    await inbox.apply(id, 's2');
    expect((await timeline(slug)).at(-1)).toMatchObject({ kind: 'note', text: 'Leads the data platform' });
  });
});

describe('undo', () => {
  it('reverts a stage change, logs the undo and makes the suggestion pending again', async () => {
    const { inbox, roles, id, timeline, changes } = await withEmail();
    await inbox.extract(id);
    await inbox.apply(id, 's1');
    const view = await inbox.undo('c1');
    expect((await roles.get(SLUG)).role.stage).toBe('applied');
    expect((await timeline()).at(-1)).toEqual({ at: '2026-12-21T10:00:00.000Z', kind: 'undone', text: 'Undid: Moved Larkspur Systems to Screening', via: itemOf(view, id).title });
    expect((await changes()).at(-1)).toEqual({ id: 'c2', at: '2026-12-21T10:00:00.000Z', undo: 'c1' });
    expect(itemOf(view, id).suggestions[0]).toMatchObject({ state: 'pending', change: null });
    expect(view.changes[0]!.undoneAt).toBe('2026-12-21T10:00:00.000Z');
    await expect(inbox.undo('c1')).rejects.toMatchObject({ code: 'already_undone' });
    await expect(inbox.undo('c9')).rejects.toMatchObject({ code: 'not_found' });
  });

  it('lists applied changes newest first with their item title and undo time for the plan (012)', async () => {
    const { inbox, id } = await withEmail();
    await inbox.extract(id);
    await inbox.apply(id, 's1');
    await inbox.apply(id, 's2');
    await inbox.undo('c1');
    const changes = await inbox.changes();
    expect(changes.map((c) => [c.id, c.undoneAt])).toEqual([['c2', null], ['c1', '2026-12-21T10:00:00.000Z']]);
    expect(changes[1]).toMatchObject({ summary: 'Moved Larkspur Systems to Screening', itemTitle: expect.stringContaining('Hi Sam'), roleName: 'Larkspur Systems · Engineering Manager' });
  });

  it('has no changes without a library', async () => {
    const { inbox } = await setup({ library: false });
    expect(await inbox.changes()).toEqual([]);
  });

  it('refuses when the role has changed since, and says the role is gone when it was deleted', async () => {
    const { inbox, roles, id, libraryDir } = await withEmail();
    await inbox.extract(id);
    await inbox.apply(id, 's1');
    await roles.setStage(SLUG, 'interviewing');
    await expect(inbox.undo('c1')).rejects.toMatchObject({ code: 'changed_since', status: 409 });
    await inbox.apply(id, 's2');
    await rm(join(libraryDir!, 'roles', SLUG), { recursive: true });
    await expect(inbox.undo('c2')).rejects.toMatchObject({ code: 'not_found', status: 404 });
  });

  it('archives a role created from the inbox', async () => {
    const { inbox, roles } = await setup();
    const id = (await inbox.add({ kind: 'paste', text: JD })).items[0]!.id;
    await inbox.extract(id);
    await inbox.apply(id, 's1');
    const view = await inbox.undo('c1');
    expect((await roles.get('kestrel-health-staff-software-engineer')).role.archived).toBe(true);
    expect(itemOf(view, id)).toMatchObject({ role: null, roleQuote: null });
  });

  it('does not offer a new role when the person already picked the item\'s role', async () => {
    const { inbox, roles } = await setup();
    await roles.create(ROLE);
    const id = (await inbox.add({ kind: 'paste', text: JD })).items[0]!.id;
    await inbox.setRole(id, SLUG);
    const item = itemOf(await inbox.extract(id), id);
    expect(item.suggestions.map((s) => s.kind)).toEqual(['note']);
  });
});

describe('questions', () => {
  it('previews the questions as import rows and records the import', async () => {
    const { inbox, id } = await withEmail();
    await inbox.extract(id);
    const preview = await inbox.questionsPreview(id, 's4');
    expect(preview.source).toBe(itemOf(await inbox.view(), id).title);
    expect(preview.preview.rows.map((r) => [r.location, r.draft?.text, r.draft?.category])).toEqual([['question 1', 'Tell me about a time you disagreed with your manager.', 'behavioral']]);
    await expect(inbox.questionsPreview(id, 's1')).rejects.toMatchObject({ code: 'invalid_request' });
    expect(itemOf(await inbox.markImported(id, 's4', 'imported-x'), id).suggestions[3]).toMatchObject({ state: 'imported', collection: 'imported-x' });
    await expect(inbox.markImported(id, 's4', 'imported-x')).rejects.toMatchObject({ code: 'not_pending' });
  });
});

describe('watched folder', () => {
  it('picks up a saved file when the watcher settles, without calling the AI', async () => {
    let fire: (() => void) | undefined;
    const watchSource: WatchSource = async (_paths, onEvent) => {
      fire = onEvent;
      return { close: () => undefined };
    };
    const timers: Timers = { setTimeout: (fn) => fn(), clearTimeout: () => undefined };
    const { inbox, inboxDir, ai } = await setup({ watchSource, timers });
    await mkdir(inboxDir, { recursive: true });
    await inbox.view();
    expect(fire).toBeDefined();
    await writeFile(join(inboxDir, 'notes.txt'), 'HM call notes');
    fire!();
    const view = await inbox.view();
    expect(await readdir(join(inboxDir, 'done'))).toEqual(['notes.txt']);
    expect(view.items).toEqual([expect.objectContaining({ source: 'watch', fileName: 'notes.txt', text: 'HM call notes' })]);
    expect(fakeCalls(ai)).toEqual([]);
    await inbox.close();
  });
});

describe('inbox: story candidates (019)', () => {
  const REVIEW = 'Performance review 2025. Sam rebuilt the on-call rotation and cut missed pages to zero in 60 days.';
  const STORY_ANSWER: ExtractionAnswer = {
    summary: 'Performance review.',
    role: null,
    suggestions: [{ kind: 'story-candidate', quote: 'cut missed pages to zero in 60 days', title: 'On-call turnaround', situation: 'The rotation was failing.', task: null, action: 'Rebuilt the on-call rotation.', result: 'Zero missed pages in 60 days.', competencies: ['performance'] }],
  };

  async function withReview() {
    const ctx = await setup({ answer: STORY_ANSWER });
    const view = await ctx.inbox.add({ kind: 'paste', text: REVIEW });
    const id = view.items[0]!.id;
    await ctx.inbox.extract(id);
    return { ...ctx, id };
  }

  it('writes a draft story on Apply and logs the change without a role', async () => {
    const { inbox, id, libraryDir, changes } = await withReview();
    const view = await inbox.apply(id, 's1');
    expect(view.items[0]!.suggestions[0]).toMatchObject({ state: 'applied', change: 'c1' });
    const text = await readFile(join(libraryDir!, 'stories', 'on-call-turnaround.md'), 'utf8');
    expect(text).toContain('draft: true');
    expect(text).toContain('source: inbox');
    expect(text).toContain(`source_ref: ${id}`);
    expect((await changes())[0]).toMatchObject({ type: 'story-candidate', role: '', story: 'on-call-turnaround', summary: 'Draft story: On-call turnaround' });
    expect(view.changes[0]).toMatchObject({ type: 'story-candidate', roleName: null });
  });

  it('removes the draft on Undo and makes the suggestion pending again', async () => {
    const { inbox, id, libraryDir } = await withReview();
    await inbox.apply(id, 's1');
    const view = await inbox.undo('c1');
    expect(view.items[0]!.suggestions[0]).toMatchObject({ state: 'pending', change: null });
    expect(await readdir(join(libraryDir!, 'stories'))).toEqual([]);
  });

  it('refuses Undo after the draft was edited, and accepts it when the draft is already gone', async () => {
    const { inbox, id, libraryDir } = await withReview();
    await inbox.apply(id, 's1');
    const file = join(libraryDir!, 'stories', 'on-call-turnaround.md');
    await writeFile(file, (await readFile(file, 'utf8')).replace(/updated: .*/, 'updated: 2026-12-22T09:00:00.000Z'));
    await expect(inbox.undo('c1')).rejects.toMatchObject({ code: 'changed_since' });
    await rm(file);
    expect((await inbox.undo('c1')).items[0]!.suggestions[0]!.state).toBe('pending');
  });
});

describe('inbox: offer terms (024)', () => {
  const LETTER = 'Larkspur Systems is pleased to offer you the Engineering Manager role at a base salary of $230,000 with a 10% target bonus. Please reply by January 24.';
  const OFFER_ANSWER: ExtractionAnswer = {
    summary: 'Offer letter.',
    role: { slug: SLUG, quote: 'Larkspur Systems is pleased to offer you' },
    suggestions: [{ kind: 'offer', quote: 'a base salary of $230,000 with a 10% target bonus', levelName: null, currency: 'USD', base: 230000, bonusPercent: 10, equityKind: null, equityValue: null, equityShares: null, equityPercent: null, strike: null, vestingYears: null, cliffMonths: null, signOn: null, teamName: null, teamSize: null, decideBy: '2027-01-24' }],
  };

  async function withLetter(options: { role?: boolean } = {}) {
    const ctx = await setup({ answer: OFFER_ANSWER });
    if (options.role !== false) await ctx.roles.create(ROLE);
    const offers = createOfferService({ content: ctx.content, roles: ctx.roles, ai: ctx.ai, now: () => NOW });
    const inbox = createInbox({ content: ctx.content, ai: ctx.ai, roles: ctx.roles, importer: createImporter({ content: ctx.content, writer: createQuestionWriter(ctx.content), collections: createCollectionStore(ctx.content), ai: ctx.ai }), offers, now: () => NOW });
    const id = (await inbox.add({ kind: 'paste', text: LETTER })).items[0]!.id;
    await inbox.extract(id);
    const offerFile = join(ctx.libraryDir!, 'offers', `${SLUG}.yaml`);
    return { ...ctx, inbox, offers, id, offerFile };
  }

  it('writes the role offer on Apply and logs it with the earlier file (none)', async () => {
    // Arrange
    const { inbox, id, offerFile, changes } = await withLetter();
    // Act
    const view = await inbox.apply(id, 's1');
    // Assert
    expect(view.items[0]!.suggestions[0]).toMatchObject({ kind: 'offer', state: 'applied', change: 'c1' });
    const text = await readFile(offerFile, 'utf8');
    expect(text).toContain('base: 230000');
    expect(text).toContain('source: inbox');
    expect(text).toContain(`source_ref: ${id}`);
    expect((await changes())[0]).toMatchObject({ type: 'offer', role: SLUG, summary: 'Offer terms: Larkspur Systems · Engineering Manager', before: null, after: { slug: SLUG } });
  });

  it('applies the edited terms, checked with the offer rules', async () => {
    const { inbox, id, offerFile } = await withLetter();
    await expect(inbox.apply(id, 's1', { base: '-1' })).rejects.toMatchObject({ code: 'validation_failed' });
    await inbox.apply(id, 's1', { base: '235,000', signOn: '20000' });
    expect(await readFile(offerFile, 'utf8')).toMatch(/base: 235000[\s\S]*sign_on: 20000/);
  });

  it('asks for the role first when the item is about none', async () => {
    const { inbox, id } = await withLetter({ role: false });
    await expect(inbox.apply(id, 's1')).rejects.toMatchObject({ code: 'no_role' });
  });

  it('restores the earlier offer byte for byte on Undo (SC-005), and removes one it created', async () => {
    const { inbox, offers, id, offerFile } = await withLetter();
    await offers.save(SLUG, { teamMatch: false, status: 'open', base: 200000, notes: 'Hand typed.' });
    const earlier = await readFile(offerFile, 'utf8');
    await inbox.apply(id, 's1');
    expect(await readFile(offerFile, 'utf8')).toContain('notes: Hand typed.');
    const view = await inbox.undo('c1');
    expect(await readFile(offerFile, 'utf8')).toBe(earlier);
    expect(view.items[0]!.suggestions[0]).toMatchObject({ state: 'pending', change: null });
    await offers.remove(SLUG);
    await inbox.apply(id, 's1');
    await inbox.undo('c3');
    await expect(readFile(offerFile, 'utf8')).rejects.toThrow();
  });

  it('refuses Undo once the offer was edited since', async () => {
    const { inbox, id, offerFile } = await withLetter();
    await inbox.apply(id, 's1');
    await writeFile(offerFile, (await readFile(offerFile, 'utf8')).replace(/updated: .*/, 'updated: 2026-12-22T09:00:00.000Z'));
    await expect(inbox.undo('c1')).rejects.toMatchObject({ code: 'changed_since' });
  });
});
