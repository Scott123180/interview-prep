import { describe, expect, it } from 'vitest';
import { type AnswerContext, checkAnswer, type PlannerAnswer, PlannerAnswerSchema } from './answer.ts';

const CONTEXT: AnswerContext = {
  weeks: 2,
  roles: new Map([['northwind', { company: 'Northwind', rounds: ['Onsite'] }]]),
  categories: new Set(['behavioral', 'system-design']),
  questions: new Map([['behavioral-led-incident', 'behavioral']]),
  collections: new Set(['core-stories']),
};

const item = (extra: Partial<PlannerAnswer['weeks'][number]['items'][number]> = {}): PlannerAnswer['weeks'][number]['items'][number] => ({
  title: 'Mock',
  layer: 'foundation',
  also: [],
  kind: 'mock',
  minutes: 30,
  day: null,
  category: 'behavioral',
  question: null,
  collection: null,
  round: null,
  condition: null,
  reason: 'Why.',
  ...extra,
});

const answer = (items: PlannerAnswer['weeks'][number]['items'], extra: Partial<PlannerAnswer> = {}): PlannerAnswer => ({
  note: 'Start here.',
  foundation: 'Core stories.',
  overlays: [{ role: 'northwind', summary: 'Design.' }],
  weeks: [{ week: 1, theme: 'Start', items }],
  readiness: [],
  ...extra,
});

describe('PlannerAnswerSchema', () => {
  it('needs null rather than missing optional values, so the CLI schema stays strict', () => {
    const { day: _day, ...missing } = item();
    expect(PlannerAnswerSchema.safeParse(answer([missing as never])).success).toBe(false);
    expect(PlannerAnswerSchema.safeParse(answer([item()])).success).toBe(true);
  });
});

describe('checkAnswer', () => {
  it('numbers items, fills every plan week and keeps the summaries', () => {
    const checked = checkAnswer(answer([item(), item({ layer: 'northwind', round: 'Onsite' })]), CONTEXT);
    expect(checked.weeks.map((w) => w.items.map((i) => i.id))).toEqual([['i1', 'i2'], []]);
    expect(checked.weeks[1]!.theme).toBe('Week 2');
    expect(checked.layers).toEqual([{ id: 'foundation', summary: 'Core stories.', rounds: [] }, { id: 'northwind', summary: 'Design.', rounds: [] }]);
    expect(checked.weeks[0]!.items[1]).toMatchObject({ layer: 'northwind', round: 'Onsite', also: [] });
  });

  it('drops items of layers not in the plan and weeks outside it, counting them', () => {
    const checked = checkAnswer(answer([item({ layer: 'ghost' })], { weeks: [{ week: 1, theme: 'A', items: [item({ layer: 'ghost' })] }, { week: 5, theme: 'B', items: [item()] }] }), CONTEXT);
    expect(checked.weeks.flatMap((w) => w.items)).toEqual([]);
    expect(checked.dropped).toBe(2);
  });

  it('clears unknown references and lets a known question set the category', () => {
    const checked = checkAnswer(
      answer([
        item({ category: 'cooking', question: 'nope', collection: 'nope', round: 'Onsite' }),
        item({ category: 'system-design', question: 'behavioral-led-incident', collection: 'core-stories', layer: 'northwind', round: 'Final' }),
      ]),
      CONTEXT,
    );
    const [a, b] = checked.weeks[0]!.items;
    expect([a!.category, a!.question, a!.collection, a!.round]).toEqual([undefined, undefined, undefined, undefined]);
    expect([b!.category, b!.question, b!.collection, b!.round]).toEqual(['behavioral', 'behavioral-led-incident', 'core-stories', undefined]);
    expect(checked.cleared).toBe(5);
  });

  it('keeps only other plan layers in also, once each', () => {
    const checked = checkAnswer(answer([item({ layer: 'northwind', also: ['foundation', 'foundation', 'northwind', 'ghost'] })]), CONTEXT);
    expect(checked.weeks[0]!.items[0]!.also).toEqual(['foundation']);
  });

  it('keeps known readiness targets once, rounding to one decimal', () => {
    const readiness = [
      { layer: 'northwind', round: 'Onsite', category: 'behavioral', target: 3.55 },
      { layer: 'northwind', round: 'Onsite', category: 'behavioral', target: 2 },
      { layer: 'ghost', round: null, category: 'behavioral', target: 3 },
      { layer: 'foundation', round: 'Onsite', category: 'cooking', target: 3 },
      { layer: 'foundation', round: 'Onsite', category: 'behavioral', target: 3 },
    ];
    expect(checkAnswer(answer([item()], { readiness }), CONTEXT).readiness).toEqual([
      { layer: 'northwind', round: 'Onsite', category: 'behavioral', target: 3.6 },
      { layer: 'foundation', category: 'behavioral', target: 3 },
    ]);
  });

  it('names an overlay without a summary after its company', () => {
    expect(checkAnswer(answer([item()], { overlays: [] }), CONTEXT).layers[1]!.summary).toBe('Prep for Northwind.');
  });
});
