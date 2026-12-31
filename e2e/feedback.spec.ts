import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { answerByTyping } from './support/live.ts';

// One journey (007): end a typed mock → graded report → retry the question. The grader is the
// fake provider's scripted answer in e2e/fixtures/ai-script.yaml; no CLI is started.

test('end a mock, read the graded report with highlights and next steps, then retry the question', async ({ page }) => {
  await page.goto('/practice?tab=all');
  await page.getByRole('radio', { name: '1 question' }).check();
  await page.getByRole('combobox', { name: 'Subcategory' }).selectOption({ label: 'Conflict' });
  await page.getByRole('button', { name: 'Start interview' }).click();
  const answer = page.getByRole('textbox', { name: 'Your answer' });
  const log = page.getByRole('log', { name: 'Conversation' });
  await expect(log).toContainText('Tell me about a time');
  await answerByTyping(page);
  await answer.fill('The situation was a disagreement about a launch date. I decided to bring data.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(log).toContainText('What would you do differently next time?');
  await answer.fill('I would involve the team earlier. As a result we would ship sooner.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await page.getByRole('link', { name: 'See your feedback' }).click();

  await expect(page.getByRole('heading', { level: 1, name: /^Behavioral mock — / })).toBeVisible();
  await expect(page.getByText('Lean hire at Senior EM')).toBeVisible();
  await expect(page.getByText(/^AI-inferred · Rubric: Behavioral \(engineering managers\) · Graded by claude-[a-z0-9-]+ \(fake, [a-z]+ effort\)/)).toBeVisible();
  await expect(page.locator('mark.hl-strong', { hasText: 'I decided to bring data.' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Next steps' })).toContainText('end it with the launch result');
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);

  const reportFile = (await page.locator('code', { hasText: 'feedback.md' }).textContent()) ?? '';
  expect(readFileSync(reportFile, 'utf8')).toContain('signal: lean-hire');

  await page.getByRole('link', { name: 'Retry this question' }).click();
  await expect(page).toHaveURL(/\/practice\?question=behavioral-/);
  await expect(page.getByRole('radio', { name: 'One question' })).toBeChecked();
  await expect(page.getByRole('combobox', { name: 'Question' })).toHaveValue(/^behavioral-/);
  await expect(page.getByRole('radio', { name: '1 question' })).toBeChecked();
});
