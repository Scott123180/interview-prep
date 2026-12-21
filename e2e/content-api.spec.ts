import { QuestionListSchema, TaxonomyWithCountsSchema } from '@interview-prep/shared';
import { expect, test } from '@playwright/test';

// The real server loads the built-in seed content at startup and serves it through the web origin.
// Only built-in content is checked: other specs change the library folder in parallel.
test('the running app serves the seed taxonomy and questions', async ({ request }) => {
  const taxonomy = TaxonomyWithCountsSchema.parse(await (await request.get('/api/taxonomy')).json());
  expect(taxonomy.categories.map((c) => c.name)).toEqual(['Behavioral', 'People management', 'System design', 'Coding', 'Open-ended']);

  const list = QuestionListSchema.parse(await (await request.get('/api/questions?source=built-in')).json());
  expect(list.total).toBeGreaterThanOrEqual(40);

  const coding = QuestionListSchema.parse(await (await request.get('/api/questions?category=coding&track=ic')).json());
  expect(coding.questions.every((q) => q.category === 'coding' && q.tracks.includes('ic'))).toBe(true);
});
