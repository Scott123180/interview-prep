import { describe, expect, it } from 'vitest';
import { createPromptLoader } from '../ai/index.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { MAX_PROMPT_QUESTIONS, planRequest, type PlanRequestInput, toPlanRole } from './request.ts';
import { fact, roleDetail } from './testing.ts';

const prompts = createPromptLoader();

async function input(extra: Partial<PlanRequestInput> = {}): Promise<PlanRequestInput> {
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir: undefined });
  return {
    today: '2026-12-22',
    start: '2026-12-21',
    weeks: 2,
    weeklyMinutes: 300,
    rules: { practice_days: ['mon', 'sat'], max_mocks_per_week: 2, foundation_floor: 25 },
    intake: { tracks: ['em'], target_levels: { em: 'senior_em' }, weeks: 2, weekly_hours: 5, days: ['mon', 'sat'], roles: [], self_ratings: { behavioral: 4 }, notes: 'Led two teams.' },
    roles: [],
    snapshot: content.snapshot(),
    facts: [],
    ...extra,
  };
}

describe('toPlanRole', () => {
  it('keeps the role’s level, stage, rounds and confirmed themes only', () => {
    const themes = { status: 'suggested' as const, themes: [{ name: 'Scaling', keywords: ['hiring'], quote: null, setBy: 'you' as const }], extractedWith: null, extractedAt: null, confirmedAt: null, jobDescriptionHash: null, leftOut: 0 };
    const level = { id: 'senior_em', status: 'confirmed' as const, setBy: 'you' as const, confidence: null, rationale: null, evidence: [], forLevelName: null, at: '2026-12-01T00:00:00.000Z', confirmedAt: null };
    const detail = roleDetail('northwind', { level, rounds: [{ name: 'Onsite', date: '2027-01-14', done: false }] }, { themes });
    expect(toPlanRole(detail)).toEqual({ slug: 'northwind', company: 'Northwind Robotics', title: 'Senior EM', level: 'Senior EM (confirmed)', stage: 'Interviewing', rounds: [{ name: 'Onsite', date: '2027-01-14', done: false }], themes: [] });
    expect(toPlanRole({ ...detail, themes: { ...themes, status: 'confirmed' } }).themes).toEqual(['Scaling (hiring)']);
  });
});

describe('planRequest', () => {
  it('holds the weeks with dates, the time, the rules, the ratings and the notes', async () => {
    const text = await planRequest(prompts, await input());
    expect(text).toContain('Week 1: Mon, Dec 21, 2026 – Sun, Dec 27, 2026\nWeek 2: Mon, Dec 28, 2026 – Sun, Jan 3, 2027');
    expect(text).toContain('Weekly minutes: 300\nPractice days: Mon, Sat\nFoundation floor: 25%');
    expect(text).toContain('Mocks per week: at most 2');
    expect(text).toContain('Direction and target levels: Engineering manager, target Senior EM');
    expect(text).toContain('Behavioral: 4/5');
    expect(text).toContain('Led two teams.');
    expect(text).toContain('No roles included: build the foundation plan only');
    expect(text).toContain('No graded sessions yet.');
  });

  it('lists each included role with its rounds in plan weeks and its confirmed themes', async () => {
    const role = { slug: 'northwind', company: 'Northwind', title: 'Senior EM', level: null, stage: 'Interviewing', rounds: [{ name: 'Onsite', date: '2027-01-14', done: false }, { name: 'Screen', date: null, done: true }], themes: ['Scaling (hiring)'] };
    const text = await planRequest(prompts, await input({ roles: [role] }));
    expect(text).toContain('## northwind\nCompany: Northwind\nTitle: Senior EM\nLevel: Not mapped\nStage: Interviewing\nRounds:\n- Onsite · 2027-01-14 (plan week 4)\n- Screen · done · no date\nConfirmed themes: Scaling (hiring)');
  });

  it('gives measured scores per category from the latest three graded sessions', async () => {
    const facts = [fact('a', { score: 2, started: '2026-12-01T00:00:00.000Z' }), fact('b', { score: 4 }), fact('c', { score: 3 }), fact('d', { score: 3.5 }), fact('e')];
    expect(await planRequest(prompts, await input({ facts }))).toContain('Behavioral: 3.5 (latest 3 graded)');
  });

  it('lists the categories and at most 150 bank questions', async () => {
    const base = await input();
    const many = Array.from({ length: 200 }, (_, i) => ({ ...base.snapshot.questions[0]!, id: `q-${i}` }));
    const text = await planRequest(prompts, { ...base, snapshot: { ...base.snapshot, questions: many } });
    expect(text).toContain('- behavioral: Behavioral (');
    expect(text.match(/^- q-\d+ · /gm)).toHaveLength(MAX_PROMPT_QUESTIONS);
  });

  it('fills the capped catalog round-robin by category in taxonomy order, so every category is listed (032, D-510)', async () => {
    const base = await input();
    const template = base.snapshot.questions[0]!;
    const behavioral = Array.from({ length: 200 }, (_, i) => ({ ...template, id: `b-${i}`, category: 'behavioral' }));
    const design = Array.from({ length: 3 }, (_, i) => ({ ...template, id: `d-${i}`, category: 'system-design' }));
    const stray = { ...template, id: 'x-0', category: 'not-in-taxonomy' };
    const text = await planRequest(prompts, { ...base, snapshot: { ...base.snapshot, questions: [...behavioral, stray, ...design] } });
    const listed = [...text.matchAll(/^- ([a-z]-\d+) · /gm)].map((m) => m[1]);

    expect(listed).toHaveLength(MAX_PROMPT_QUESTIONS);
    expect(listed.slice(0, 3)).toEqual(['b-0', 'd-0', 'x-0']);
    expect(listed).toEqual(expect.arrayContaining(['d-0', 'd-1', 'd-2', 'x-0']));
  });
});

