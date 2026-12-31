import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { answerByTyping } from './support/live.ts';

// Runs against the fake interviewer scripted in e2e/fixtures/ai-script.yaml (AI_PROVIDER=fake):
// opening question, one follow-up, closing. No CLI is ever started (constitution II, III).

async function savedSession(page: Page): Promise<{ file: string; text: string }> {
  await expect(page.getByRole('heading', { level: 1, name: /^Behavioral mock — / })).toBeVisible();
  const file = (await page.locator('code').first().textContent()) ?? '';
  expect(file).toMatch(/sessions\/\d{4}-\d{2}-\d{2}-behavioral-[a-z0-9-]+\/session\.md$/);
  return { file, text: readFileSync(file, 'utf8') };
}

test('set up a behavioral mock, answer a question and its follow-up, and find the session file', async ({ page }) => {
  await page.goto('/practice?tab=all');
  await expect(page.getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'All options' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('radio', { name: '1 question' }).check();
  await page.getByRole('combobox', { name: 'Subcategory' }).selectOption({ label: 'Conflict' });
  await page.getByRole('button', { name: 'Start interview' }).click();

  await expect(page).toHaveURL(/\/live\//);
  await expect(page.getByRole('navigation', { name: 'App' })).toHaveCount(0);
  const log = page.getByRole('log', { name: 'Conversation' });
  await expect(log).toContainText('Tell me about a time you strongly disagreed with someone at work.');
  await expect(page.getByText('Question 1 of 1')).toBeVisible();

  const answer = page.getByRole('textbox', { name: 'Your answer' });
  await answerByTyping(page);
  await answer.fill('The situation was a disagreement about a launch date. I decided to bring data.');
  await expect(page.getByLabel('Situation: found')).toBeVisible();
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(log).toContainText('What would you do differently next time?');
  await expect(page.getByText('Question 1 of 1')).toBeVisible();

  await page.getByRole('textbox', { name: 'Scratchpad' }).fill('remember the numbers');
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await answer.fill('I would involve the team earlier. As a result we would ship sooner.');
  await answer.press('Control+Enter');
  await expect(log).toContainText('Thank you, that is all the time we have today.');
  await expect(page.getByText('Interview complete.')).toBeVisible();

  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);

  await page.getByRole('link', { name: 'See your feedback' }).click();
  const { file, text } = await savedSession(page);
  expect(text).toContain('status: completed');
  expect(text).toMatch(/questions:\n {2}- behavioral-/);
  expect(text).toContain('**Interviewer (follow-up):** What would you do differently next time?');
  expect(text).toContain('**You:** I would involve the team earlier.');
  expect(readFileSync(file.replace(/session\.md$/, 'scratchpad.md'), 'utf8')).toBe('remember the numbers');
});

test('practice one question from its detail page and end early', async ({ page }) => {
  await page.goto('/question-bank/questions/behavioral-project-that-failed');
  await page.getByRole('link', { name: 'Practice this question' }).click();

  await expect(page.getByRole('radio', { name: 'One question' })).toBeChecked();
  await expect(page.getByRole('combobox', { name: 'Question' })).toHaveValue('behavioral-project-that-failed');
  await page.getByRole('button', { name: 'Start interview' }).click();

  await expect(page.getByRole('log', { name: 'Conversation' })).toContainText('Tell me about a time');
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'End interview' }).click();

  const { text } = await savedSession(page);
  expect(text).toContain('status: ended-early');
  expect(text).toContain('questions:\n  - behavioral-project-that-failed');
  await expect(page.getByText('Ended early')).toBeVisible();
  await expect(page.getByText('Nothing to grade: no question was answered in this session.')).toBeVisible();
});

test('open with small talk, then answer question 1, and see the small talk rated in the report (028)', async ({ page }) => {
  await page.goto('/practice?tab=all');
  await page.getByRole('radio', { name: '1 question' }).check();
  await page.getByRole('combobox', { name: 'Subcategory' }).selectOption({ label: 'Conflict' });
  await page.getByRole('checkbox', { name: 'Start with small talk' }).check();
  await page.getByRole('button', { name: 'Start interview' }).click();

  const log = page.getByRole('log', { name: 'Conversation' });
  await expect(log).toContainText('How has your week been so far?');
  await expect(page.getByText('Small talk', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('region', { name: 'Small talk' })).toContainText('Warm-up chat before the first question');
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);

  await answerByTyping(page);
  const answer = page.getByRole('textbox', { name: 'Your answer' });
  await answer.fill('Pretty good, thanks. Busy but fun. How about yours?');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(log).toContainText('Shall we get started?');
  await expect(page.getByText('Question 1 of 1')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Answer shape' })).toBeVisible();

  await answer.fill('The situation was a disagreement about a launch date. I decided to bring data. I would involve the team earlier. As a result we would ship sooner.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(page.getByText('Interview complete.')).toBeVisible();
  await page.getByRole('link', { name: 'See your feedback' }).click();

  const section = page.getByRole('region', { name: 'Small talk' });
  await expect(section).toContainText('Rating 3.8/5', { timeout: 15_000 });
  await expect(section).toContainText("Tip: Keep it to one or two sentences, then follow the interviewer's lead.");
  await expect(page.getByRole('heading', { name: 'Rubric scores' })).toBeVisible();
  const report = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(report.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  const { text } = await savedSession(page);
  expect(text).toContain('small_talk: true');
  expect(text).toContain('## Small talk\n\n**Interviewer:** Hi, good to meet you!');
});

test('get a note after each answer and a coach hint on request, both listed in the report (029)', async ({ page }) => {
  await page.goto('/practice?tab=all');
  await page.getByRole('radio', { name: '1 question' }).check();
  await page.getByRole('combobox', { name: 'Subcategory' }).selectOption({ label: 'Conflict' });
  await page.getByRole('radio', { name: 'After each answer' }).check();
  await expect(page.getByText(/Notes after each answer send the question and your answers/)).toBeVisible();
  await page.getByRole('button', { name: 'Start interview' }).click();

  const log = page.getByRole('log', { name: 'Conversation' });
  await expect(log).toContainText('Tell me about a time you strongly disagreed');
  const coach = page.getByRole('region', { name: 'Coach' });
  await coach.getByRole('button', { name: 'Ask the coach for a hint' }).click();
  await expect(coach).toContainText('Pick a story where you changed someone\'s mind with data');
  await expect(log).not.toContainText('Pick a story where you changed');

  await answerByTyping(page);
  const answer = page.getByRole('textbox', { name: 'Your answer' });
  await answer.fill('The situation was a disagreement about a launch date. I decided to bring data.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(log).toContainText('What would you do differently next time?');
  const notes = page.getByRole('region', { name: 'Answer notes' });
  await expect(notes).toContainText('Question 1 · 3/5');
  await expect(notes).toContainText('close with the result and a number');
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);

  await answer.fill('I would involve the team earlier. As a result we would ship sooner.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(page.getByText('Interview complete.')).toBeVisible();
  await page.getByRole('link', { name: 'See your feedback' }).click();

  await expect(page.getByRole('list', { name: 'About this session' })).toContainText('Coach hints used: 1', { timeout: 15_000 });
  await expect(page.getByRole('list', { name: 'Notes during the interview' }).first()).toContainText('3/5 · A clear situation');
  await expect(page.getByRole('list', { name: 'Coach hints used' }).first()).toContainText('Pick a story where you changed');
  const { text } = await savedSession(page);
  expect(text).toContain('feedback: after-each');
  expect(text).toContain('answer_notes:');
  expect(text).toContain('coach_hints:');
});
