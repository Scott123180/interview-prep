import { type FileIssue, parseStoryBody, renderStoryBody, type Story, type StoryFrontMatter, StoryFrontMatterSchema } from '@interview-prep/shared';
import { stringify } from 'yaml';
import type { z } from 'zod';
import { parseFrontMatter } from '../content/index.ts';

/** The stories folder of a library (contracts/files.md). */
export const STORIES_FOLDER = 'stories';
const WHOLE_FILE = '(file)';
const KNOWN = new Set(Object.keys(StoryFrontMatterSchema.shape));

export type StoryRead = { ok: true; story: Story; extra: Record<string, unknown> } | { ok: false; issue: FileIssue };

function issueOf(file: string, error: z.ZodError, input: Record<string, unknown>): FileIssue {
  const issue = error.issues[0]!;
  const field = issue.path.length > 0 ? issue.path.map(String).join('.') : WHOLE_FILE;
  const missing = issue.path.length > 0 && input[String(issue.path[0])] === undefined;
  return { file, field, message: missing ? 'Required.' : issue.message };
}

function toStory(fm: StoryFrontMatter, body: string, slug: string, file: string): Story {
  return {
    slug, title: fm.title, ...parseStoryBody(body), competencies: fm.competencies, tracks: fm.tracks, roles: fm.roles, metrics: fm.metrics,
    strength: fm.strength ?? null, lastRehearsed: fm.last_rehearsed ?? null, source: fm.source, sourceRef: fm.source_ref ?? null,
    draft: fm.draft ?? false, created: fm.created ?? null, updated: fm.updated ?? null, file,
  };
}

/** Parse and validate one story file; problems name the file and the field (FR-002). Unknown keys come back as `extra`. */
export function readStoryText(text: string, file: string, slug: string): StoryRead {
  const parsed = parseFrontMatter(text);
  if (!parsed.ok) return { ok: false, issue: { file, field: WHOLE_FILE, message: parsed.message } };
  const result = StoryFrontMatterSchema.safeParse(parsed.data);
  if (!result.success) return { ok: false, issue: issueOf(file, result.error, parsed.data) };
  const extra = Object.fromEntries(Object.entries(parsed.data).filter(([key]) => !KNOWN.has(key)));
  return { ok: true, story: toStory(result.data, parsed.body, slug, file), extra };
}

const nonEmpty = <T>(list: readonly T[]) => (list.length > 0 ? list : undefined);

function frontMatterOf(story: Story): Record<string, unknown> {
  const fields: Record<string, unknown> = {
    title: story.title, competencies: nonEmpty(story.competencies), tracks: nonEmpty(story.tracks), roles: nonEmpty(story.roles), metrics: nonEmpty(story.metrics),
    strength: story.strength ?? undefined, last_rehearsed: story.lastRehearsed ?? undefined, source: story.source, source_ref: story.sourceRef ?? undefined,
    draft: story.draft ? true : undefined, created: story.created ?? undefined, updated: story.updated ?? undefined,
  };
  return Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
}

/** The file text: known fields in a fixed order, then kept unknown keys, then the four headed parts. */
export function renderStoryFile(story: Story, extra: Record<string, unknown>): string {
  const front = stringify({ ...frontMatterOf(story), ...extra }, { lineWidth: 0 }).trimEnd();
  return `---\n${front}\n---\n${renderStoryBody(story)}`;
}
