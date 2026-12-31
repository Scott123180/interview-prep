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

  it('has a standard loop per track whose rounds name seed categories, interviewer personas and questions at every level (023, D-378)', () => {
    const interviewers = new Set(seed.personas.filter((p) => p.kind === 'interviewer').map((p) => p.id));
    for (const track of ['em', 'ic'] as const) {
      const { loop, levels } = seed.scale.tracks[track];
      expect(loop?.length, track).toBeGreaterThanOrEqual(3);
      for (const round of loop ?? []) {
        expect(seed.taxonomy.categories.some((c) => c.id === round.type), `${track}: ${round.name}`).toBe(true);
        expect(round.persona && interviewers.has(round.persona), `${track}: ${round.name}`).toBe(true);
        for (const level of levels) {
          const found = seed.questions.some((q) => q.category === round.type && (q.levels.length === 0 || q.levels.includes(level.id)) && (round.type !== 'coding' || q.coding !== undefined));
          expect(found, `${track}: ${round.name} at ${level.id}`).toBe(true);
        }
      }
    }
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

  it('has the eight rubrics (007 FR-001, 020 system design, 021 coding, 028 small talk) with descriptions, an expectation for every level of their tracks and observable signals', () => {
    const rubrics = Object.fromEntries(seed.rubrics.map((r) => [r.id, [r.categories, r.tracks ?? ['em', 'ic']]]));

    expect(rubrics).toEqual({
      'behavioral-em': [['behavioral'], ['em']],
      'behavioral-ic': [['behavioral'], ['ic']],
      'people-management': [['people-management'], ['em']],
      'leadership-strategy': [['people-management'], ['em', 'ic']],
      general: [['open-ended', 'system-design', 'coding'], ['em', 'ic']],
      'system-design': [['system-design'], ['em', 'ic']],
      coding: [['coding'], ['em', 'ic']],
      'small-talk': [['behavioral', 'people-management', 'open-ended'], ['em', 'ic']],
    });
    expect(seed.rubrics.find((r) => r.id === 'system-design')!.dimensions.map((d) => d.id)).toEqual(['requirements', 'estimation', 'api-data-model', 'architecture', 'deep-dive', 'scalability', 'communication']);
    expect(seed.rubrics.find((r) => r.id === 'coding')!.dimensions.map((d) => d.id)).toEqual(['understanding', 'approach', 'code-quality', 'correctness', 'communication', 'independence']);
    // Small talk is judged the same at every level (028): no level expectations.
    for (const rubric of seed.rubrics.filter((r) => r.id !== 'small-talk')) {
      const levels = (rubric.tracks ?? ['em', 'ic']).flatMap((t) => seed.scale.tracks[t].levels.map((l) => l.id));
      expect(rubric.dimensions.length, rubric.id).toBeGreaterThanOrEqual(4);
      for (const d of rubric.dimensions) {
        expect(Object.keys(d.expectations ?? {}).sort(), `${rubric.id}.${d.id}`).toEqual([...levels].sort());
        expect(d.signals.length, `${rubric.id}.${d.id}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('has a small-talk rubric with signals and a small-talk style on every built-in persona (028)', () => {
    const smallTalk = seed.rubrics.find((r) => r.id === 'small-talk')!;

    expect(smallTalk.dimensions.map((d) => d.id)).toEqual(['warmth', 'engagement', 'brevity', 'composure']);
    for (const d of smallTalk.dimensions) expect(d.signals.length, d.id).toBeGreaterThanOrEqual(2);
    for (const p of seed.personas) expect(p.smallTalk, p.id).toBeTruthy();
  });

  it('points the strategy and org design questions at the leadership and strategy rubric', () => {
    const named = seed.questions.filter((q) => q.subcategory === 'strategy' || q.subcategory === 'org-design');

    expect(named.length).toBeGreaterThanOrEqual(3);
    for (const q of named) expect(q.rubric, q.id).toBe('leadership-strategy');
  });
});
