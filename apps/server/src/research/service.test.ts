import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ResearchEvent, TimelineEvent } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime, type FakeScript } from '../ai/index.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { createCollectionStore, createQuestionWriter } from '../questionBank/index.ts';
import { createImporter } from '../questionImport/index.ts';
import { createRoleService } from '../roles/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { renderBriefFile } from './briefFile.ts';
import { createResearchService, RESEARCH_TIMEOUT_MS } from './index.ts';
import { answerFixture, sampleFront } from './testing.ts';

const tempDir = useTempDir();
const NOW = new Date(2026, 11, 22, 10, 0).getTime();
const TODAY = '2026-12-22';
const INPUT = { company: 'Northwind Robotics', title: 'Senior EM', track: 'em' as const, levelName: 'M2', jobDescription: 'Lead two teams.', notes: 'PRIVATE note' };

async function setup(research: unknown = 'ok') {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir, { recursive: true });
  const answer = research === 'ok' ? await answerFixture('answer-ok') : research;
  const script: FakeScript = { complete: { 'research/system': answer } };
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: script });
  const roles = createRoleService({ content, ai, now: () => NOW });
  const writer = createQuestionWriter(content);
  const collections = createCollectionStore(content);
  const importer = createImporter({ content, writer, collections });
  const service = createResearchService({ content, ai, roles, importer, writer, collections, now: () => NOW });
  const { role } = await roles.create(INPUT);
  const folder = join(libraryDir, 'roles', role.slug);
  const timeline = async (): Promise<TimelineEvent[]> => (await readFile(join(folder, 'timeline.jsonl'), 'utf8')).trim().split('\n').map((l) => JSON.parse(l) as TimelineEvent);
  const calls = () => ai.fake!.calls.filter((c) => c.promptId === 'research/system');
  return { service, roles, content, slug: role.slug, folder, libraryDir, timeline, calls };
}

async function drain(events: AsyncIterable<ResearchEvent>): Promise<ResearchEvent[]> {
  const seen: ResearchEvent[] = [];
  for await (const event of events) seen.push(event);
  return seen;
}

type Setup = Awaited<ReturnType<typeof setup>>;
const researched = async (s: Setup) => {
  await drain(await s.service.run(s.slug));
  return s;
};

describe('research service: a run', () => {
  it('shows no brief before the first run, with the research job and the folder', async () => {
    const { service, slug } = await setup();
    expect(await service.view(slug)).toMatchObject({
      slug, company: 'Northwind Robotics', state: 'none', brief: null, issue: null, running: null, failure: null,
      research: { provider: 'fake', model: 'claude-opus-5-5', effort: 'medium' }, folder: `roles/${slug}/research/`, values: [],
    });
  });

  it('streams started then done, saves the brief of today and records it on the timeline', async () => {
    const { service, slug, folder, timeline } = await setup();
    const events = await drain(await service.run(slug));

    expect(events.map((e) => e.type)).toEqual(['started', 'done']);
    const done = events[1] as Extract<ResearchEvent, { type: 'done' }>;
    expect(done.research.state).toBe('ready');
    expect(done.research.brief).toMatchObject({ company: 'Northwind Robotics', ageDays: 0, stale: false, dropped: 0, file: join(folder, 'research', `${TODAY}-brief.md`) });
    expect(await readdir(join(folder, 'research'))).toEqual([`${TODAY}-brief.md`]);
    expect((await timeline()).at(-1)).toEqual({ at: new Date(NOW).toISOString(), kind: 'researched', sources: 7, file: `${TODAY}-brief.md` });
  });

  it('calls the research job once with the long time limit and only the allowed role fields', async () => {
    const { service, slug, calls } = await setup();
    await drain(await service.run(slug));
    expect(calls()).toHaveLength(1);
    expect(calls()[0]!.prompt).toContain('Company: Northwind Robotics');
    expect(calls()[0]!.prompt).not.toContain('PRIVATE');
    expect(RESEARCH_TIMEOUT_MS).toBe(900_000);
  });

  it('joins a run already in progress instead of starting a second one, and shows it as running', async () => {
    const { service, slug, calls } = await setup();
    const first = await service.run(slug);
    const running = await service.view(slug);
    const second = await service.run(slug);
    await Promise.all([drain(first), drain(second)]);

    expect(running.running).toEqual({ startedAt: new Date(NOW).toISOString() });
    expect(calls()).toHaveLength(1);
    expect((await service.view(slug)).running).toBeNull();
  });

  it('keeps the earlier brief and shows the failure when a run fails, with no fallback', async () => {
    const { service, slug, folder, calls } = await setup({ fail: 'timeout' });
    await mkdir(join(folder, 'research'), { recursive: true });
    await writeFile(join(folder, 'research', '2026-11-18-brief.md'), renderBriefFile({ ...sampleFront, generated_at: new Date(2026, 10, 18, 9).toISOString() }));

    const events = await drain(await service.run(slug));

    expect(events.map((e) => e.type)).toEqual(['started', 'failure']);
    const view = await service.view(slug);
    expect(view.failure).toMatchObject({ kind: 'timeout' });
    expect(view.brief).toMatchObject({ ageDays: 34, stale: true });
    expect(await readdir(join(folder, 'research'))).toEqual(['2026-11-18-brief.md']);
    expect(calls()).toHaveLength(1);
  });

  it('fails as unusable when no finding cites a source, saving nothing', async () => {
    const empty = { sections: [{ id: 'news', findings: [{ text: 'x', sources: [] }] }], values: [], persona: null, questions: [], level_hint: null, process_hint: null };
    const { service, slug } = await setup(empty);
    const events = await drain(await service.run(slug));
    expect(events.at(-1)).toMatchObject({ type: 'failure', failure: { kind: 'invalid_output' }, research: { state: 'none' } });
  });

  it('replaces a brief of the same day and keeps older ones', async () => {
    const s = await researched(await setup());
    await writeFile(join(s.folder, 'research', '2026-11-18-brief.md'), renderBriefFile(sampleFront));
    await drain(await s.service.run(s.slug));
    expect((await readdir(join(s.folder, 'research'))).sort()).toEqual(['2026-11-18-brief.md', `${TODAY}-brief.md`]);
  });

  it('reports an invalid newest brief naming the file and field', async () => {
    const { service, slug, folder } = await setup();
    await mkdir(join(folder, 'research'), { recursive: true });
    const file = join(folder, 'research', '2026-12-01-brief.md');
    await writeFile(file, '---\ncompany: X\n---\nbody\n');
    expect(await service.view(slug)).toMatchObject({ state: 'invalid', brief: null, issue: { file, field: 'title' } });
  });

  it('refuses an unknown role', async () => {
    const { service } = await setup();
    await expect(service.view('nope')).rejects.toMatchObject({ code: 'not_found' });
    await expect(service.run('nope')).rejects.toMatchObject({ code: 'not_found' });
  });
});

describe('research service: suggestions', () => {
  it('adds the values to the role with their source addresses, and removes them again', async () => {
    const s = await researched(await setup());

    const view = await s.service.act(s.slug, 'values', 'accept');

    expect(view.brief?.suggestions.values?.state).toBe('accepted');
    expect(view.values).toEqual([
      { name: 'Safety first', description: 'Stop the line when a rollout looks unsafe.', sources: ['https://northwind.example/careers/values'] },
      { name: 'Own the outcome', description: 'Follow work through to results.', sources: ['https://northwind.example/careers/values'] },
    ]);
    expect(await readFile(join(s.folder, 'role.yaml'), 'utf8')).toContain('values:\n  - name: Safety first');
    expect((await s.timeline()).at(-1)).toMatchObject({ kind: 'research', action: 'accepted', finding: 'values', text: 'Safety first, Own the outcome' });

    const removed = await s.service.act(s.slug, 'values', 'remove');
    expect(removed.values).toEqual([]);
    expect(removed.brief?.suggestions.values?.state).toBe('pending');
    expect((await s.timeline()).at(-1)).toMatchObject({ action: 'removed', finding: 'values' });
  });

  it('removes values accepted from an earlier brief after a refresh, whatever the new brief says (review fix)', async () => {
    const s = await researched(await setup());
    await s.service.act(s.slug, 'values', 'accept');
    await drain(await s.service.run(s.slug));
    const dismissed = await s.service.act(s.slug, 'values', 'dismiss');
    expect(dismissed.values).toHaveLength(2);

    const removed = await s.service.act(s.slug, 'values', 'remove');

    expect(removed.values).toEqual([]);
    expect(removed.brief?.suggestions.values?.state).toBe('dismissed');
    expect((await s.timeline()).at(-1)).toMatchObject({ action: 'removed', finding: 'values' });
    await expect(s.service.act(s.slug, 'values', 'remove')).rejects.toMatchObject({ code: 'not_pending' });
  });

  it('dismisses and restores a hint without touching the role', async () => {
    const s = await researched(await setup());
    const before = await readFile(join(s.folder, 'role.yaml'), 'utf8');
    expect((await s.service.act(s.slug, 'level', 'dismiss')).brief?.suggestions.level?.state).toBe('dismissed');
    expect((await s.service.act(s.slug, 'level', 'restore')).brief?.suggestions.level?.state).toBe('pending');
    expect((await readFile(join(s.folder, 'role.yaml'), 'utf8')).replace(/updated: .*/, '')).toBe(before.replace(/updated: .*/, ''));
    expect((await s.timeline()).slice(-2).map((e) => (e.kind === 'research' ? e.action : e.kind))).toEqual(['dismissed', 'restored']);
  });

  it('writes the persona to the library, tied to the role, and gives a second one a free name', async () => {
    const s = await researched(await setup());

    const view = await s.service.act(s.slug, 'persona', 'accept');

    const id = `${s.slug}-safety-minded-hiring-manager`;
    expect(view.brief?.suggestions.persona).toMatchObject({ state: 'accepted', file: `personas/${id}.md` });
    expect(s.content.snapshot().personas.find((p) => p.id === id)).toMatchObject({ source: 'research', role: s.slug, sources: ['https://reports.example/northwind'], kind: 'interviewer' });

    await s.service.act(s.slug, 'persona', 'dismiss').catch(() => undefined);
    await drain(await s.service.run(s.slug));
    expect((await s.service.act(s.slug, 'persona', 'accept')).brief?.suggestions.persona?.file).toBe(`personas/${id}-2.md`);
  });

  it('refuses a move the suggestion does not allow, and any move without a brief', async () => {
    const s = await setup();
    await expect(s.service.act(s.slug, 'values', 'accept')).rejects.toMatchObject({ code: 'no_brief', status: 409 });
    await researched(s);
    await expect(s.service.act(s.slug, 'values', 'remove')).rejects.toMatchObject({ code: 'not_pending' });
  });
});

describe('research service: reported questions', () => {
  it('previews the reported questions through the import review', async () => {
    const s = await researched(await setup());
    const { source, preview } = await s.service.questionsPreview(s.slug);
    expect(source).toBe('Northwind Robotics research');
    expect(preview.rows.map((r) => [r.draft?.text, r.draft?.category])).toEqual([
      ['Tell me about a time you stopped a launch for safety reasons.', 'behavioral'],
      ['How would you design a fleet telemetry pipeline?', 'system-design'],
    ]);
  });

  it('writes the confirmed questions unverified with their source into Reported: <Company>, then extends it', async () => {
    const s = await researched(await setup());
    const { preview } = await s.service.questionsPreview(s.slug);
    const items = preview.rows.map((r) => ({ draft: { ...r.draft!, category: r.draft!.category ?? 'behavioral', subcategory: r.draft!.subcategory ?? 'conflict' } }));

    const result = await s.service.confirmQuestions(s.slug, items.slice(0, 1));

    expect(result.collection).toMatchObject({ name: 'Reported: Northwind Robotics', questionCount: 1, kind: 'hand' });
    const question = s.content.getQuestion(result.questions[0]!.id);
    expect(question).toMatchObject({ source: 'research', verified: false, sourceUrl: 'https://reports.example/northwind' });
    expect(result.research.brief?.suggestions.questions).toMatchObject({ state: 'accepted', collection: result.collection.id });
    expect((await s.timeline()).at(-1)).toMatchObject({ action: 'accepted', finding: 'questions', text: '1 reported question to Reported: Northwind Robotics' });

    await drain(await s.service.run(s.slug));
    const again = await s.service.confirmQuestions(s.slug, items.slice(1));
    expect(again.collection).toMatchObject({ id: result.collection.id, questionCount: 2 });
  });

  it('refuses questions that were not reported, and a review when the questions are no longer pending', async () => {
    const s = await researched(await setup());
    const draft = { text: 'A made-up question?', category: 'behavioral', subcategory: 'conflict', tracks: [], levels: [], tags: [], signals: [], followUps: [] };
    await expect(s.service.confirmQuestions(s.slug, [{ draft }])).rejects.toMatchObject({ code: 'validation_failed' });
    await s.service.act(s.slug, 'questions', 'dismiss');
    await expect(s.service.questionsPreview(s.slug)).rejects.toMatchObject({ code: 'not_pending' });
  });
});
