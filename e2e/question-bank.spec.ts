import { expect, test } from '@playwright/test';

// Journey: browse by subcategory, clear, search, open a question (US1, US2; 032 research fields). Built-in content only:
// other specs add questions to the library in parallel.
test('browse a subcategory, search, and open a question', async ({ page }) => {
  await page.goto('/question-bank');
  await expect(page.getByRole('heading', { level: 1, name: 'Question bank' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Categories' })).toHaveAttribute('aria-selected', 'true');

  const people = page.getByRole('group', { name: /^People management/ });
  await people.getByRole('button', { name: /^Performance, / }).click();
  const crumb = page.getByRole('heading', { level: 2 });
  await expect(crumb).toHaveText('People management › Performance');
  const table = page.getByRole('table', { name: 'Questions' });
  await expect(table.getByRole('link', { name: 'Managing an underperformer' })).toBeVisible();
  await expect(table.getByText('System design', { exact: false })).toHaveCount(0);

  await page.reload();
  await expect(crumb).toHaveText('People management › Performance');

  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(crumb).toHaveText('All questions');

  await page.getByRole('searchbox', { name: 'Search all questions' }).fill('underperforming');
  await expect(crumb).toHaveText('Search: "underperforming"');
  await table.getByRole('link', { name: 'Managing an underperformer' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Managing an underperformer' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'What interviewers look for' })).toContainText('Diagnosed the cause before acting');
  await expect(page.getByRole('region', { name: 'Likely follow-ups' })).toContainText("What if the plan hadn't worked?");
  // Research fields (032): why it is asked, pitfalls and cited references.
  await expect(page.getByRole('region', { name: 'Why interviewers ask this' })).toContainText('Handling performance is a core management duty');
  await expect(page.getByRole('region', { name: 'Common pitfalls' })).toContainText('Waited too long to address it');
  await expect(page.getByRole('region', { name: 'References' }).getByRole('link', { name: 'How to prepare for your engineering manager interview' })).toHaveAttribute('target', '_blank');
  await expect(page.getByText('questions/people-management/performance/people-underperformer.md')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Practice this question' })).toHaveAttribute('href', '/practice?question=people-underperformer');
});
