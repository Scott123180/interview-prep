import { beforeAll, describe, expect, it } from 'vitest';
import { BUILT_IN_CONTENT_DIR } from './index.ts';
import { buildSnapshot, type ContentSnapshot } from './snapshot.ts';

let seed: ContentSnapshot;

beforeAll(async () => {
  seed = await buildSnapshot({ builtInDir: BUILT_IN_CONTENT_DIR });
});

const FR_024_TAXONOMY = {
  behavioral: ['leadership', 'conflict', 'failure', 'ownership', 'ambiguity', 'collaboration'],
  'people-management': ['hiring', 'performance', 'growth-mentoring', 'org-design', 'strategy', 'stakeholders'],
  'system-design': ['storage', 'messaging', 'real-time', 'search', 'apis-rate-limits', 'data-pipelines', 'deep-dive'],
  coding: ['arrays-strings', 'intervals', 'trees', 'graphs', 'dp', 'concurrency'],
  'open-ended': ['intro-pitch', 'why-us', 'career-story', 'questions-for-them'],
};

describe('built-in seed content', () => {
  it('loads with zero issues', () => {
    expect(seed.issues).toEqual([]);
  });

  it('has the five wireframe categories with their subcategories, including the technical deep dive', () => {
    const shape = Object.fromEntries(seed.taxonomy.categories.map((c) => [c.id, c.subcategories.map((s) => s.id)]));

    expect(shape).toEqual(FR_024_TAXONOMY);
  });

  it('has the app level scale for both tracks', () => {
    expect(seed.scale.tracks.em.levels.map((l) => l.id)).toEqual(['em', 'senior_em', 'director', 'sr_director']);
    expect(seed.scale.tracks.ic.levels.map((l) => l.id)).toEqual(['senior', 'staff', 'senior_staff', 'principal']);
  });

  it('has at least 40 questions, at least 4 per category and one per subcategory', () => {
    expect(seed.questions.length).toBeGreaterThanOrEqual(40);
    for (const category of seed.taxonomy.categories) {
      const inCategory = seed.questions.filter((q) => q.category === category.id);
      expect(inCategory.length, category.id).toBeGreaterThanOrEqual(4);
      for (const sub of category.subcategories) expect(inCategory.some((q) => q.subcategory === sub.id), `${category.id}/${sub.id}`).toBe(true);
    }
  });

  it('targets each track with at least 10 questions and uses every difficulty', () => {
    for (const track of ['em', 'ic'] as const) expect(seed.questions.filter((q) => q.tracks.includes(track)).length, track).toBeGreaterThanOrEqual(10);
    expect(new Set(seed.questions.map((q) => q.difficulty))).toEqual(new Set(['easy', 'medium', 'hard']));
  });

  it('gives every question at least two signals and two follow-ups, in a file named by its id under its category folder', () => {
    for (const q of seed.questions) {
      expect(q.signals.length, q.id).toBeGreaterThanOrEqual(2);
      expect(q.followUps.length, q.id).toBeGreaterThanOrEqual(2);
      expect(q.path.endsWith(`/${q.id}.md`), `${q.id} file name matches id`).toBe(true);
      expect(q.path.startsWith(`questions/${q.category}/${q.subcategory}/`), `${q.id} folder matches category`).toBe(true);
    }
  });

  it('has the four wireframe interviewer personas with their pushback (006 FR-030)', () => {
    const personas = Object.fromEntries(seed.personas.map((p) => [p.id, [p.kind, p.pushback]]));

    expect(personas).toEqual({
      'bar-raiser': ['interviewer', 'high'],
      'friendly-recruiter': ['interviewer', 'low'],
      'hiring-manager': ['interviewer', 'medium'],
      'staff-engineer': ['interviewer', 'medium'],
    });
    for (const p of seed.personas) expect(p.description.length, p.id).toBeGreaterThan(80);
  });
});
