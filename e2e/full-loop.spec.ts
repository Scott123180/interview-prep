import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { answerByTyping } from './support/live.ts';

// One journey (023): a General EM full loop cut to two behavioral rounds, run back to back, then
// graded from the loop page. The interviewer and the grader are the fake provider's scripted
// replies in e2e/fixtures/ai-script.yaml; no CLI is started.

async function answerTheRound(page: Page) {
  const log = page.getByRole('log', { name: 'Conversation' });
  const answer = page.getByRole('textbox', { name: 'Your answer' });
  await expect(log).toContainText('Tell me about a time');
  await answerByTyping(page);
  await answer.fill('The situation was a disagreement about a launch date. I decided to bring data.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(log).toContainText('What would you do differently next time?');
  await answer.fill('I would involve the team earlier. As a result we would ship sooner.');
  await page.getByRole('button', { name: 'Send answer' }).click();
}

async function noSeriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
}

test('plan a two-round loop, run the rounds back to back, grade the loop and read its debrief', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/practice?type=full-loop');
  await expect(page.getByRole('radio', { name: /^Full loop/ })).toBeChecked();
  await expect(page.getByText('The standard loop for Engineering manager.')).toBeVisible();
  const types = page.getByRole('combobox', { name: 'Type' });
  await expect(types).toHaveCount(4);
  await types.nth(0).selectOption({ label: 'Behavioral' });
  await types.nth(1).selectOption({ label: 'Behavioral' });
  await types.nth(2).selectOption({ label: 'Leave out' });
  await types.nth(3).selectOption({ label: 'Leave out' });
  await page.getByRole('radio', { name: '1 question' }).check();
  await expect(page.getByText(/^2 rounds/)).toBeVisible();
  await noSeriousViolations(page);
  await page.getByRole('button', { name: 'Start loop' }).click();

  await expect(page).toHaveURL(/\/live\//);
  await expect(page.getByText('Loop round 1 of 2 · Question 1 of 1')).toBeVisible();
  await answerTheRound(page);
  await expect(page.getByText('Round 1 of 2 done.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'See your feedback' })).toHaveCount(0);
  await noSeriousViolations(page);
  await page.getByRole('button', { name: 'Start round 2: Hiring manager' }).click();

  await expect(page.getByText('Loop round 2 of 2 · Question 1 of 1')).toBeVisible();
  await answerTheRound(page);
  await expect(page.getByText('Loop complete.')).toBeVisible();
  await page.getByRole('link', { name: 'See the loop report' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Senior EM loop' })).toBeVisible();
  const rounds = page.getByRole('list', { name: 'Rounds' }).getByRole('listitem');
  await expect(rounds).toHaveCount(2);
  await expect(rounds.nth(0)).toContainText('Round 1 · Recruiter screen');
  await expect(rounds.nth(1)).toContainText('Round 2 · Hiring manager');
  await page.getByRole('button', { name: 'Grade the loop' }).click();
  await expect(page.getByText('Loop signal (practice estimate): Lean hire')).toBeVisible({ timeout: 20_000 });
  await expect(rounds.nth(0)).toContainText(/Lean hire · score \d\.\d \/ 5/);
  await expect(page.getByText(/^Strongest: Round 1 · Recruiter screen/)).toBeVisible();
  await noSeriousViolations(page);

  const loopFile = (await page.locator('code').first().textContent()) ?? '';
  expect(loopFile).toMatch(/loops\/\d{4}-\d{2}-\d{2}-em-loop(-\d+)?\.yaml$/);
  expect(readFileSync(loopFile, 'utf8')).toMatch(/rounds:\n {2}- name: Recruiter screen\n {4}type: behavioral/);

  await rounds.nth(1).getByRole('link', { name: 'Session' }).click();
  await expect(page.getByText('Part of a full loop:')).toBeVisible();
  await page.goto('/history');
  await expect(page.getByRole('link', { name: 'Loop round 2 of 2' }).first()).toBeVisible();
});
