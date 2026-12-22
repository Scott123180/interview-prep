import { readFile } from 'node:fs/promises';
import { type BriefFrontMatter, type ResearchAnswer, ResearchAnswerSchema } from '@interview-prep/shared';

/** A recorded research answer from `fixtures/` (answer-ok, answer-missing-citations, answer-bad-url). */
export async function answerFixture(name: string): Promise<ResearchAnswer> {
  const text = await readFile(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8');
  return ResearchAnswerSchema.parse(JSON.parse(text));
}

/** A small brief with every kind of suggestion (states vary). */
export const sampleFront: BriefFrontMatter = {
  company: 'Northwind Robotics',
  title: 'Senior EM',
  generated_at: '2026-12-22T10:00:00.000Z',
  ai: { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' },
  dropped: 1,
  sources: [
    { n: 1, url: 'https://northwind.example/blog', title: 'Fleet [data] blog', accessed: '2026-12-22', published: 'Oct 2026' },
    { n: 2, url: 'https://northwind.example/values', title: 'Our values', accessed: '2026-12-22' },
  ],
  sections: [
    { id: 'products', findings: [{ text: 'Three robot lines.', sources: [1, 2] }] },
    { id: 'news', findings: [] },
  ],
  suggestions: {
    values: { state: 'accepted', items: [{ name: 'Safety first', description: 'Stop the line.', sources: [2] }] },
    persona: { state: 'pending', name: 'Safety HM', pushback: 'medium', description: 'Calm.', rounds: [], sources: [1] },
    questions: { state: 'pending', items: [{ text: 'Why us?', category: 'behavioral', sources: [1] }] },
    level: { state: 'dismissed', text: 'M2 is two teams.', sources: [2] },
  },
};
