import { join } from 'node:path';
import { type Competency, competenciesOf, coverageOf, type RehearsalStats, type Story, type StoryBankView, type StoryInput, type StoryRole, type StorySource, type StoryView } from '@interview-prep/shared';
import type { ContentLibrary } from '../content/index.ts';
import type { SessionFact } from '../history/index.ts';
import { BankError, removeFile, serialized, writableLibrary, writeFileAtomic } from '../questionBank/index.ts';
import type { RoleService } from '../roles/index.ts';
import { storySlug } from './slug.ts';
import { renderStoryFile, STORIES_FOLDER } from './storyFile.ts';
import { createStoryIndex, type IndexedStory } from './storyIndex.ts';

export interface StoryServiceOptions {
  content: ContentLibrary;
  roles: Pick<RoleService, 'list' | 'get'>;
  now?: () => number;
  /** Session facts for rehearsal counts (late-bound: history is built after practice, which needs stories). */
  facts?: () => Promise<SessionFact[]>;
}

type Valid = IndexedStory & { read: { ok: true; story: Story; extra: Record<string, unknown> } };
const isValid = (s: IndexedStory): s is Valid => s.read.ok;
const notFound = (slug: string) => new BankError('not_found', `There is no story "${slug}" in your library.`, 404);
const byTitle = (a: Story, b: Story) => a.title.localeCompare(b.title) || a.slug.localeCompare(b.slug);
const isActive = (r: { archived: boolean; stage: string }) => !r.archived && r.stage !== 'closed';

function statsOf(facts: readonly SessionFact[], slug: string): RehearsalStats {
  const done = facts.filter((f) => f.story === slug && f.answered && f.status !== 'active').sort((a, b) => a.started.localeCompare(b.started));
  const last = done.at(-1);
  return { count: done.length, lastScore: last?.score ?? null, lastSession: last?.id ?? null };
}

/** The story bank (specs/019-story-bank): files in `stories/`, rebuilt from disk on every read. */
export function createStoryService(options: StoryServiceOptions) {
  const { content, roles } = options;
  const now = options.now ?? Date.now;
  const iso = () => new Date(now()).toISOString();
  const index = createStoryIndex({ libraryDir: () => content.roots().libraryDir });
  const queue = serialized();

  async function valid(): Promise<Valid[]> {
    return (await index.load()).filter(isValid);
  }

  async function find(slug: string): Promise<Valid> {
    const found = (await valid()).find((s) => s.slug === slug);
    if (!found) throw notFound(slug);
    return found;
  }

  async function roleContext(): Promise<{ roles: StoryRole[]; competencies: Competency[] }> {
    const list = (await roles.list()).roles;
    const details = await Promise.all(list.filter(isActive).map((r) => roles.get(r.slug).catch(() => undefined)));
    const values = details.flatMap((d) => (d ? [{ slug: d.role.slug, company: d.role.company, active: true, values: d.role.values }] : []));
    return { roles: list.map((r) => ({ slug: r.slug, name: `${r.company} · ${r.title}`, active: isActive(r) })), competencies: competenciesOf(content.snapshot().taxonomy, values) };
  }

  async function viewOf(story: Story): Promise<StoryView> {
    const [context, facts] = await Promise.all([roleContext(), options.facts?.() ?? Promise.resolve([])]);
    return { story, rehearsals: statsOf(facts, story.slug), ...context };
  }

  async function write(story: Story, extra: Record<string, unknown>): Promise<Story> {
    await writableLibrary(content.roots());
    await writeFileAtomic(story.file, renderStoryFile(story, extra));
    return story;
  }

  /** A new story file named from its title (FR-004). */
  async function add(input: StoryInput, meta: { source?: StorySource | undefined; sourceRef?: string | undefined; draft?: boolean }): Promise<Story> {
    const libraryDir = await writableLibrary(content.roots());
    const taken = new Set((await index.load()).map((s) => s.slug));
    const slug = storySlug(input.title, (s) => taken.has(s));
    const at = iso();
    const story: Story = {
      ...input, slug, lastRehearsed: null, source: meta.source ?? 'manual', sourceRef: meta.sourceRef ?? null, draft: meta.draft ?? false,
      created: at, updated: at, file: join(libraryDir, STORIES_FOLDER, `${slug}.md`),
    };
    return write(story, {});
  }

  /** Read, change and write one story inside the queue. */
  function change(slug: string, apply: (story: Story) => Story): Promise<Story> {
    return queue(async () => {
      const found = await find(slug);
      return write({ ...apply(found.read.story), updated: iso() }, found.read.extra);
    });
  }

  async function bank(): Promise<StoryBankView> {
    const [loaded, context] = await Promise.all([index.load(), roleContext()]);
    const stories = loaded.filter(isValid).map((s) => s.read.story).sort(byTitle);
    const issues = loaded.flatMap((s) => (s.read.ok ? [] : [s.read.issue]));
    return { library: content.roots().libraryDir !== undefined, stories, issues, ...context };
  }

  async function removeDraft(slug: string, updated: string): Promise<void> {
    await queue(async () => {
      const found = (await valid()).find((s) => s.slug === slug);
      if (!found) return;
      if (found.read.story.updated !== updated) throw new BankError('changed_since', 'This story has changed since; delete it from the Story bank instead.', 409);
      await removeFile(found.file);
    });
  }

  /** What the coach's pick reads (D-311): finished stories, and competencies with no story. */
  async function picks() {
    const [stories, context] = await Promise.all([valid(), roleContext()]);
    const all = stories.map((s) => s.read.story);
    const gaps = coverageOf(all, context.competencies).gaps.map((c) => ({ id: c.id, name: c.name }));
    return { stories: all.filter((s) => !s.draft).sort(byTitle).map((s) => ({ slug: s.slug, title: s.title, lastRehearsed: s.lastRehearsed })), gaps };
  }

  return {
    bank,
    picks,
    list: async () => (await valid()).map((s) => s.read.story).sort(byTitle),
    /** One story, or undefined when it is gone (practice and grading read it). */
    story: async (slug: string) => (await valid()).find((s) => s.slug === slug)?.read.story,
    competencies: async () => (await roleContext()).competencies,
    get: async (slug: string) => viewOf((await find(slug)).read.story),
    create: async (input: StoryInput, meta: { source?: StorySource | undefined; sourceRef?: string | undefined }) => viewOf(await queue(() => add(input, meta))),
    update: async (slug: string, input: StoryInput) => viewOf(await change(slug, (s) => ({ ...s, ...input, draft: false }))),
    setStrength: async (slug: string, strength: number) => viewOf(await change(slug, (s) => ({ ...s, strength }))),
    markRehearsed: async (slug: string, day: string) => void (await change(slug, (s) => ({ ...s, lastRehearsed: day }))),
    remove: (slug: string) =>
      queue(async () => {
        await writableLibrary(content.roots());
        await removeFile((await find(slug)).file);
        return { deleted: slug };
      }),
    /** An inbox draft (D-312): the slug and the `updated` time Undo compares against. */
    createDraft: async (input: StoryInput, sourceRef: string) => {
      const story = await queue(() => add(input, { source: 'inbox', sourceRef, draft: true }));
      return { slug: story.slug, updated: story.updated!, title: story.title };
    },
    removeDraft,
  };
}

export type StoryService = ReturnType<typeof createStoryService>;
