import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Question } from '@interview-prep/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { guessCategory } from './categorize.ts';
import { readEntries } from './formats.ts';
import { normalizeText } from './normalize.ts';
import { toRecord } from './records.ts';

/** The built-in bank checked the way the importer compares questions (032 FR-006, research R4). */

const IMPORT_FIXTURES = new URL('../../../../e2e/fixtures/import/', import.meta.url);
const STOP_WORDS = new Set('a an and are as at be but by did do does for from had has have how i if in into is it its me my of on or our so that the their them then there these they this time to was we were what when where which who why will with would you your'.split(' '));
/** Pairs at or above this share of content words are near-duplicates (research R4). */
const NEAR_DUPLICATE = 0.6;

let bank: readonly Question[];

beforeAll(async () => {
  bank = (await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR })).snapshot().questions;
});

const words = (q: Question) => new Set(normalizeText(`${q.title} ${q.text}`).split(' ').filter((w) => w.length > 2 && !STOP_WORDS.has(w)));

function jaccard(a: Set<string>, b: Set<string>): number {
  let shared = 0;
  for (const w of a) if (b.has(w)) shared += 1;
  return shared / (a.size + b.size - shared || 1);
}

function repeated(values: readonly { id: string; key: string }[]): string[] {
  const first = new Map<string, string>();
  return values.flatMap(({ id, key }) => {
    const seen = first.get(key);
    if (seen === undefined) first.set(key, id);
    return seen === undefined ? [] : [`${seen} = ${id}`];
  });
}

async function importFixtureTexts(): Promise<string[]> {
  const files = await readdir(IMPORT_FIXTURES);
  const texts = await Promise.all(files.map(async (f) => (readEntries(f, await readFile(join(IMPORT_FIXTURES.pathname, f), 'utf8')).entries ?? []).flatMap((e) => (e.raw ? [toRecord(e.raw).draft.text] : []))));
  return texts.flat().filter(Boolean);
}

describe('built-in bank duplicates (032)', () => {
  it('has no two questions with the same normalized text or title', () => {
    expect(repeated(bank.map((q) => ({ id: q.id, key: normalizeText(q.text) })))).toEqual([]);
    expect(repeated(bank.map((q) => ({ id: q.id, key: normalizeText(q.title) })))).toEqual([]);
  });

  it('has no near-duplicate pair within a category', () => {
    const sets = bank.map((q) => ({ q, words: words(q) }));
    const near = sets.flatMap((a, i) => sets.slice(i + 1).filter((b) => b.q.category === a.q.category && jaccard(a.words, b.words) >= NEAR_DUPLICATE).map((b) => `${a.q.id} ~ ${b.q.id}`));

    expect(near).toEqual([]);
  });

  it('matches only the E2E import fixtures\' one deliberate duplicate, so their duplicate counts stay put', async () => {
    // The importer compares a row with each question's text and title (duplicates.ts).
    const byText = new Map(bank.flatMap((q) => [[normalizeText(q.title), q.id] as const, [normalizeText(q.text), q.id] as const]));

    const matched = (await importFixtureTexts()).flatMap((t) => byText.get(normalizeText(t)) ?? []);

    expect(matched).toEqual(['open-why-leaving']);
  });
});

describe('built-in taxonomy keywords (032)', () => {
  it('keeps everyday words out of the new subcategories\' keyword guesses', async () => {
    const { taxonomy } = (await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR })).snapshot();
    const guess = (text: string) => guessCategory(taxonomy, { text, tags: [] });

    expect(guess('Tell me about a time you had to mediate a dispute over code review style between two engineers.')).toMatchObject({ category: 'behavioral', subcategory: 'conflict' });
    expect(guess('Imagine your team disagrees with a peer team about comments in code reviews.')).toMatchObject({ category: 'behavioral', subcategory: 'conflict' });
    expect(guess('Design a video streaming service with adaptive bitrate.')).toMatchObject({ category: 'system-design', subcategory: 'media-files' });
    expect(guess('What are your salary expectations?')).toMatchObject({ category: 'open-ended', subcategory: 'offer-logistics' });
    // Common words that are new subcategory names must not pull design prompts into other categories (032 review).
    for (const text of ['Design a food delivery app like DoorDash.', 'Design a logistics tracking system for parcels.', 'Design a social media feed with reliability in mind.'])
      expect(guess(text)?.category, text).toBe('system-design');
  });

  it('files execution and growth of systems and code away from stakeholders and mentoring (038)', async () => {
    const { taxonomy } = (await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR })).snapshot();
    const guess = (text: string) => guessCategory(taxonomy, { text, tags: [] });

    for (const text of ['Design a distributed task execution engine.', 'Design a growth platform for experiments.'])
      expect(guess(text)?.category, text).toBe('system-design');
    for (const text of ['How would you grow the system to 10x traffic?', 'Grow capital with at most k projects.', 'Fewest edits to execute to turn one name into another.', 'Where would you need to grow in this role?'])
      expect(['growth-mentoring', 'stakeholders'], text).not.toContain(guess(text).subcategory);
  });

  it('still files exec and people-growth prompts under stakeholders and mentoring (038)', async () => {
    const { taxonomy } = (await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR })).snapshot();
    const guess = (text: string) => guessCategory(taxonomy, { text, tags: [] });

    for (const text of ['How do you deliver bad news to an exec?', 'How do you keep the execs informed?', 'How do you keep executives aligned?'])
      expect(guess(text), text).toMatchObject({ category: 'people-management', subcategory: 'stakeholders' });
    for (const text of ['How do you grow engineers on your team?', 'How do you grow a strong senior engineer into a staff engineer?', 'How do you help the people on your team grow?', 'How do you grow your reports?', 'How do you grow an engineer into a tech lead?'])
      expect(guess(text), text).toMatchObject({ category: 'people-management', subcategory: 'growth-mentoring' });
  });
});
