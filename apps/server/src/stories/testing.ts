import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { Story, StoryInput } from '@interview-prep/shared';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { createRoleService } from '../roles/index.ts';
import { fakeAi } from '../test-helpers.ts';
import type { SessionFact } from '../history/index.ts';
import { createStoryService } from './service.ts';

export const STORY_NOW = Date.parse('2026-12-21T10:00:00.000Z');

/** A complete story input; tests override what they need. */
export function storyInput(overrides: Partial<StoryInput> = {}): StoryInput {
  return {
    title: 'On-call turnaround', notes: '', situation: 'Six-person team.', task: 'Fix reliability.', action: 'Pairing and runbooks.', result: 'Zero missed pages in 60 days.',
    competencies: ['performance'], tracks: ['em'], roles: [], metrics: [], strength: null, ...overrides,
  };
}

/** A story as the API returns it; tests override what they need. */
export function makeStory(overrides: Partial<Story> = {}): Story {
  return {
    slug: 'on-call', title: 'On-call turnaround', notes: '', situation: 'Six-person team.', task: 'Fix reliability.', action: 'Pairing and runbooks.', result: 'Zero missed pages in 60 days.',
    competencies: ['performance'], tracks: ['em'], roles: [], metrics: [], strength: null, lastRehearsed: null, source: 'manual', sourceRef: null, draft: false,
    created: null, updated: null, file: '/lib/stories/on-call.md', ...overrides,
  };
}

/** A story service over a fresh library folder with the built-in content and a roles service. */
export async function storySetup(dir: string, options: { facts?: () => Promise<SessionFact[]>; now?: () => number } = {}) {
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir, { recursive: true });
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
  const now = options.now ?? (() => STORY_NOW);
  const roles = createRoleService({ content, ai: await fakeAi(), now });
  const stories = createStoryService({ content, roles, now, facts: options.facts });
  return { stories, roles, content, libraryDir, file: (slug: string) => join(libraryDir, 'stories', `${slug}.md`) };
}
