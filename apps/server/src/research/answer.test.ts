import { type ResearchAnswer, ResearchAnswerSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { isAiFailure } from '../ai/index.ts';
import { checkAnswer } from './answer.ts';
import { answerFixture } from './testing.ts';

const ctx = {
  company: 'Northwind Robotics',
  title: 'Senior EM',
  generatedAt: '2026-12-22T10:00:00.000Z',
  today: '2026-12-22',
  ai: { provider: 'fake' as const, model: 'claude-opus-5-5', effort: 'medium' as const },
  categories: ['behavioral', 'system-design'],
};

const empty: ResearchAnswer = { sections: [], values: [], persona: null, questions: [], level_hint: null, process_hint: null };

describe('checkAnswer', () => {
  it('numbers sources in first-cited order, ignoring the part after #, dated today', async () => {
    const front = checkAnswer(await answerFixture('answer-ok'), ctx);

    expect(front.sources.slice(0, 3)).toEqual([
      { n: 1, url: 'https://northwind.example/blog/fleet-data', title: 'Fleet data at Northwind', accessed: '2026-12-22', published: 'Oct 2026' },
      { n: 2, url: 'https://news.example/northwind-outdoor', title: 'Northwind goes outdoors', accessed: '2026-12-22', published: 'Nov 2026' },
      { n: 3, url: 'https://northwind.example/careers', title: 'Careers', accessed: '2026-12-22' },
    ]);
    expect(front.sections.find((s) => s.id === 'culture')!.findings[0]!.sources).toEqual([1, 3]);
  });

  it('cuts a long address used as the title of an untitled source to the title limit', () => {
    const url = `https://x.example/${'a'.repeat(300)}`;
    const front = checkAnswer({ ...empty, sections: [{ id: 'news', findings: [{ text: 'A finding.', sources: [{ url, title: ' ', published: null }] }] }] }, ctx);
    expect(front.sources[0]!.title.length).toBeLessThanOrEqual(200);
    expect(front.sources[0]!.url).toBe(url);
  });

  it('keeps every section in the fixed order with the suggestions and the run facts', async () => {
    const front = checkAnswer(await answerFixture('answer-ok'), ctx);

    expect(front.sections.map((s) => s.id)).toEqual(['products', 'culture', 'values', 'interviews', 'news']);
    expect(front).toMatchObject({ company: 'Northwind Robotics', title: 'Senior EM', generated_at: ctx.generatedAt, ai: ctx.ai, dropped: 0 });
    expect(front.suggestions.values?.items.map((v) => v.name)).toEqual(['Safety first', 'Own the outcome']);
    expect(front.suggestions.persona).toMatchObject({ state: 'pending', name: 'Safety-minded hiring manager', pushback: 'medium', rounds: ['hiring manager'] });
    expect(front.suggestions.questions?.items[1]).toMatchObject({ category: 'system-design' });
    expect(front.suggestions.level?.text).toContain('M2');
    expect(front.suggestions.process?.state).toBe('pending');
  });

  it('drops and counts findings and suggestions that cite nothing', async () => {
    const front = checkAnswer(await answerFixture('answer-missing-citations'), ctx);

    expect(front.sections.find((s) => s.id === 'products')!.findings.map((f) => f.text)).toEqual(['The autonomy platform serves three robot lines.']);
    expect(front.suggestions.values).toBeUndefined();
    expect(front.suggestions.persona).toBeUndefined();
    expect(front.suggestions.process).toBeUndefined();
    expect(front.suggestions.questions?.items).toEqual([{ text: 'Why Northwind?', sources: [2] }]);
    expect(front.dropped).toBe(5);
  });

  it('keeps only web addresses: a malformed or non-http source does not count', async () => {
    const front = checkAnswer(await answerFixture('answer-bad-url'), ctx);

    expect(front.sources.map((s) => s.url)).toEqual(['https://northwind.example/eng']);
    expect(front.sections.find((s) => s.id === 'culture')!.findings).toEqual([{ text: 'Engineers write design docs before building.', sources: [1] }]);
    expect(front.dropped).toBe(2);
  });

  it('cuts long text and keeps at most eight findings per section', () => {
    const source = [{ url: 'https://x.example', title: 'X', published: null }];
    const findings = Array.from({ length: 10 }, (_, i) => ({ text: `${i} ${'word '.repeat(200)}`, sources: source }));
    const front = checkAnswer({ ...empty, sections: [{ id: 'news', findings }] }, ctx);

    const news = front.sections.find((s) => s.id === 'news')!.findings;
    expect(news).toHaveLength(8);
    expect(news[0]!.text.length).toBeLessThanOrEqual(400);
    expect(news[0]!.text.endsWith('…')).toBe(true);
  });

  it('fails as an unusable answer when no finding has a source', () => {
    const answer = ResearchAnswerSchema.parse({ ...empty, sections: [{ id: 'news', findings: [{ text: 'x', sources: [] }] }] });
    let error: unknown;
    try {
      checkAnswer(answer, ctx);
    } catch (e) {
      error = e;
    }
    expect(isAiFailure(error) && error.kind === 'invalid_output' && error.source === 'fake').toBe(true);
  });
});
