import { readFile, rm, writeFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { BankError } from '../questionBank/index.ts';
import { useTempDir } from '../test-helpers.ts';
import type { SessionFact } from '../history/index.ts';
import { storyInput, storySetup } from './testing.ts';

const tempDir = useTempDir();

const fact = (overrides: Partial<SessionFact>): SessionFact => ({
  id: 's1', day: '2026-12-20', started: '2026-12-20T09:00:00.000Z', status: 'completed', type: 'people-management', questions: [], role: null, round: null,
  answered: true, score: 3.5, dimensions: [], delivery: [], starts: [], story: null, signal: null, loop: null, solo: null, ...overrides,
});

describe('story service: files', () => {
  it('creates stories/<slug>.md with created and updated, and lists it', async () => {
    const { stories, file } = await storySetup(await tempDir());
    const view = await stories.create(storyInput(), {});
    expect(view.story).toMatchObject({ slug: 'on-call-turnaround', created: '2026-12-21T10:00:00.000Z', updated: '2026-12-21T10:00:00.000Z', source: 'manual', draft: false });
    expect(await readFile(file('on-call-turnaround'), 'utf8')).toContain('## Situation\n\nSix-person team.');
    expect((await stories.bank()).stories.map((s) => s.slug)).toEqual(['on-call-turnaround']);
  });

  it('numbers a second story with the same title and never uses reserved names', async () => {
    const { stories } = await storySetup(await tempDir());
    await stories.create(storyInput(), {});
    expect((await stories.create(storyInput(), {})).story.slug).toBe('on-call-turnaround-2');
    expect((await stories.create(storyInput({ title: 'New' }), {})).story.slug).toBe('new-2');
  });

  it('keeps the slug and unknown keys on update and clears the draft mark', async () => {
    const { stories, file } = await storySetup(await tempDir());
    const { slug } = await stories.createDraft(storyInput(), 'item-1');
    await writeFile(file(slug), (await readFile(file(slug), 'utf8')).replace('title:', 'color: blue\ntitle:'));
    const view = await stories.update(slug, storyInput({ title: 'Renamed' }));
    expect(view.story).toMatchObject({ slug, title: 'Renamed', draft: false, source: 'inbox', sourceRef: 'item-1' });
    expect(await readFile(file(slug), 'utf8')).toContain('color: blue');
  });

  it('removes a story and answers 404 for an unknown one', async () => {
    const { stories } = await storySetup(await tempDir());
    const { story } = await stories.create(storyInput(), {});
    expect(await stories.remove(story.slug)).toEqual({ deleted: story.slug });
    await expect(stories.get(story.slug)).rejects.toMatchObject({ code: 'not_found', status: 404 });
  });

  it('shows hand edits and reports invalid files with file and field', async () => {
    const { stories, file } = await storySetup(await tempDir());
    const { story } = await stories.create(storyInput(), {});
    await writeFile(file(story.slug), (await readFile(file(story.slug), 'utf8')).replace('competencies:\n  - performance', 'competencies:\n  - performance\n  - hiring'));
    expect((await stories.bank()).stories[0]!.competencies).toEqual(['performance', 'hiring']);
    await writeFile(file('broken'), '---\ntitle: Broken\nstrength: 9\n---\n');
    expect((await stories.bank()).issues).toEqual([{ file: file('broken'), field: 'strength', message: 'Use 1 to 5.' }]);
  });

  it('sets the strength and the rehearsal day', async () => {
    const { stories } = await storySetup(await tempDir());
    const { story } = await stories.create(storyInput(), {});
    expect((await stories.setStrength(story.slug, 4)).story.strength).toBe(4);
    await stories.markRehearsed(story.slug, '2026-12-21');
    expect((await stories.get(story.slug)).story.lastRehearsed).toBe('2026-12-21');
  });

  it('refuses to write without a library folder', async () => {
    const { stories, content } = await storySetup(await tempDir());
    await content.setLibraryDir(undefined);
    await expect(stories.create(storyInput(), {})).rejects.toBeInstanceOf(BankError);
  });
});

describe('story service: drafts from the inbox', () => {
  it('removes an unchanged draft, refuses an edited one, and accepts one already gone', async () => {
    const { stories, file } = await storySetup(await tempDir());
    const draft = await stories.createDraft(storyInput({ title: 'Hiring push' }), 'item-1');
    expect((await stories.get(draft.slug)).story).toMatchObject({ draft: true, source: 'inbox', sourceRef: 'item-1' });
    await stories.removeDraft(draft.slug, draft.updated);
    await expect(stories.get(draft.slug)).rejects.toMatchObject({ code: 'not_found' });
    await stories.removeDraft(draft.slug, draft.updated);
    let clock = Date.parse('2026-12-21T10:00:00.000Z');
    const timed = await storySetup(await tempDir(), { now: () => clock });
    const second = await timed.stories.createDraft(storyInput(), 'item-2');
    clock += 60_000;
    await timed.stories.update(second.slug, storyInput({ title: 'Edited' }));
    await expect(timed.stories.removeDraft(second.slug, second.updated)).rejects.toMatchObject({ code: 'changed_since', status: 409 });
    await rm(file('none'), { force: true });
  });
});

describe('story service: views', () => {
  it('lists competencies with active roles values and the roles', async () => {
    const { stories, roles } = await storySetup(await tempDir());
    const { role } = await roles.create({ company: 'Acme', title: 'EM', track: 'em' });
    await roles.applyChange(role.slug, (r) => ({ role: { ...r, values: [{ name: 'Customer obsession', sources: ['https://acme.example/values'] }] }, events: [] }));
    const bank = await stories.bank();
    expect(bank.competencies.map((c) => c.id)).toContain('customer-obsession');
    expect(bank.competencies[0]).toMatchObject({ group: 'behavioral' });
    expect(bank.roles).toEqual([{ slug: role.slug, name: 'Acme · EM', active: true }]);
  });

  it('counts finished rehearsals with an answer and the last score', async () => {
    const facts = async () => [
      fact({ id: 'a', story: 'on-call-turnaround', started: '2026-12-19T09:00:00.000Z', score: 2 }),
      fact({ id: 'b', story: 'on-call-turnaround', started: '2026-12-20T09:00:00.000Z', score: 4 }),
      fact({ id: 'c', story: 'on-call-turnaround', answered: false }),
      fact({ id: 'd', story: 'other' }),
    ];
    const { stories } = await storySetup(await tempDir(), { facts });
    const { story } = await stories.create(storyInput(), {});
    expect((await stories.get(story.slug)).rehearsals).toEqual({ count: 2, lastScore: 4, lastSession: 'b' });
  });
});

describe('story service: the pick (D-311)', () => {
  it('offers finished stories and the competencies no story covers, ignoring drafts for stories but not for coverage', async () => {
    const { stories } = await storySetup(await tempDir());
    await stories.create(storyInput({ competencies: ['leadership'] }), {});
    await stories.createDraft(storyInput({ title: 'Draft one', competencies: ['conflict'] }), 'inbox-item');
    const picks = await stories.picks();
    expect(picks.stories).toEqual([{ slug: 'on-call-turnaround', title: 'On-call turnaround', lastRehearsed: null }]);
    expect(picks.gaps.map((g) => g.id)).not.toContain('leadership');
    expect(picks.gaps.map((g) => g.id)).not.toContain('conflict');
    expect(picks.gaps[0]).toEqual({ id: 'failure', name: 'Failure' });
  });
});
