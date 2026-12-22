import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { TimelineEvent } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime, type FakeScript } from '../ai/index.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { createRoleService } from './index.ts';

const tempDir = useTempDir();
const NOW = Date.parse('2026-12-21T10:00:00.000Z');
const JD = 'Lead 2 teams through their tech leads. You own on-call health and hiring in a growth year.';
const INPUT = { company: 'Northwind', title: 'Senior EM', track: 'em' as const, jobDescription: JD };
const ANSWER = {
  themes: [
    { name: 'Hiring', keywords: ['hiring', 'growth'], quote: 'hiring in a growth year' },
    { name: 'On-call', keywords: ['on-call', 'incident'], quote: 'on-call health' },
    { name: 'Safety', keywords: ['safety'], quote: 'safety culture' },
  ],
};

async function setup(answer: FakeScript['complete'] = { 'extraction/themes-system': ANSWER }) {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir, { recursive: true });
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: { complete: answer } });
  const roles = createRoleService({ content, ai, now: () => NOW });
  const { role } = await roles.create(INPUT);
  const folder = join(libraryDir, 'roles', role.slug);
  const themesFile = join(folder, 'themes.yaml');
  return { roles, slug: role.slug, folder, themesFile };
}

describe('role themes: extract', () => {
  it('stores suggested themes with their quotes, the job used and the left-out count', async () => {
    const { roles, slug, themesFile } = await setup();
    const detail = await roles.extractThemes(slug);
    expect(detail.themes).toMatchObject({ status: 'suggested', leftOut: 1, extractedAt: '2026-12-21T10:00:00.000Z', extractedWith: { provider: 'fake', model: 'claude-opus-5-5', effort: 'low' } });
    expect(detail.themes?.themes.map((t) => t.quote)).toEqual(['hiring in a growth year', 'on-call health']);
    expect(detail.themesStale).toBe(false);
    expect(detail.extraction).toEqual({ provider: 'fake', model: 'claude-opus-5-5', effort: 'low' });
    expect(await readFile(themesFile, 'utf8')).toMatch(/job_description_hash: [0-9a-f]{16}/);
  });

  it('refuses a role without a job description, naming the field', async () => {
    const { roles, slug } = await setup();
    await roles.update(slug, { ...INPUT, jobDescription: undefined });
    await expect(roles.extractThemes(slug)).rejects.toMatchObject({ code: 'validation_failed', status: 422, fields: [{ field: 'jobDescription' }] });
  });

  it('writes nothing when the AI fails', async () => {
    const { roles, slug, themesFile } = await setup({ 'extraction/themes-system': { fail: 'timeout' } });
    await expect(roles.extractThemes(slug)).rejects.toMatchObject({ code: 'ai_failed', status: 502 });
    await expect(stat(themesFile)).rejects.toThrow();
  });

  it('marks themes stale when the job description changes', async () => {
    const { roles, slug } = await setup();
    await roles.extractThemes(slug);
    const detail = await roles.update(slug, { ...INPUT, jobDescription: `${JD} Also safety culture.` });
    expect(detail.themesStale).toBe(true);
    expect(detail.themes?.status).toBe('suggested');
  });
});

describe('role themes: save', () => {
  it('confirms the list, keeping AI themes that are unchanged and marking the rest as yours', async () => {
    const { roles, slug } = await setup();
    await roles.extractThemes(slug);
    const detail = await roles.saveThemes(slug, {
      themes: [
        { name: 'Hiring', keywords: ['hiring', 'growth'], quote: 'hiring in a growth year' },
        { name: 'On-call health', keywords: ['on-call'], quote: 'on-call health' },
        { name: 'Mentoring', keywords: ['mentor'], quote: 'invented passage' },
      ],
    });
    expect(detail.themes).toMatchObject({ status: 'confirmed', confirmedAt: '2026-12-21T10:00:00.000Z', leftOut: 1, extractedWith: { provider: 'fake' } });
    expect(detail.themes?.themes).toEqual([
      { name: 'Hiring', keywords: ['hiring', 'growth'], quote: 'hiring in a growth year', setBy: 'ai' },
      { name: 'On-call health', keywords: ['on-call'], quote: 'on-call health', setBy: 'you' },
      { name: 'Mentoring', keywords: ['mentor'], quote: null, setBy: 'you' },
    ]);
  });

  it('saves themes written by hand when none were extracted', async () => {
    const { roles, slug } = await setup();
    const detail = await roles.saveThemes(slug, { themes: [{ name: 'Safety', keywords: ['safety'] }] });
    expect(detail.themes).toMatchObject({ status: 'confirmed', extractedWith: null, jobDescriptionHash: null });
    expect(detail.themesStale).toBe(false);
  });

  it('reports an invalid themes file and shows no themes', async () => {
    const { roles, slug, themesFile } = await setup();
    await writeFile(themesFile, 'status: maybe\nthemes: []\n');
    const detail = await roles.get(slug);
    expect(detail.themes).toBeNull();
    expect(detail.themesIssue).toMatchObject({ file: themesFile, field: 'status' });
  });
});

describe('role practice events', () => {
  it('appends a practiced event without rewriting role.yaml', async () => {
    const { roles, slug, folder } = await setup();
    const before = await readFile(join(folder, 'role.yaml'), 'utf8');
    await roles.recordPractice(slug, { session: '2026-12-21-behavioral-hiring-manager', mock: 'Behavioral', round: 'Onsite' });
    const lines = (await readFile(join(folder, 'timeline.jsonl'), 'utf8')).trim().split('\n').map((l) => JSON.parse(l) as TimelineEvent);
    expect(lines.at(-1)).toEqual({ at: '2026-12-21T10:00:00.000Z', kind: 'practiced', session: '2026-12-21-behavioral-hiring-manager', mock: 'Behavioral', round: 'Onsite' });
    expect(await readFile(join(folder, 'role.yaml'), 'utf8')).toBe(before);
  });

  it('refuses a role that is gone', async () => {
    const { roles, slug, folder } = await setup();
    await rm(folder, { recursive: true });
    await expect(roles.recordPractice(slug, { session: 'x', mock: 'Behavioral' })).rejects.toMatchObject({ code: 'not_found' });
  });
});
