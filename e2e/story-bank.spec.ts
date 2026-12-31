import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { e2eEnvironment } from './support/servers.ts';
import { answerByTyping } from './support/live.ts';

// Story bank journey (019): a graded answer → Save as story → edit → the coverage matrix updates
// → Rehearse → the rehearsal report → last rehearsed is written. The interviewer and the grader
// are the fake provider's scripted answers in e2e/fixtures/ai-script.yaml; no CLI is started.

const { libraryDir } = e2eEnvironment('e2e');
const TITLE = 'Launch date disagreement';

async function expectNoSeriousA11yIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
}

async function answerTwice(page: Page) {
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
}

const today = () => new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

test('save a graded answer as a story, see the matrix update, rehearse it and see last rehearsed', async ({ page }) => {
  await page.goto('/practice?tab=all');
  await page.getByRole('radio', { name: '1 question' }).check();
  await page.getByRole('combobox', { name: 'Subcategory' }).selectOption({ label: 'Conflict' });
  await page.getByRole('button', { name: 'Start interview' }).click();
  await answerTwice(page);
  await expect(page.getByText('Lean hire at Senior EM')).toBeVisible();

  await page.getByRole('link', { name: 'Save as story' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'New story' })).toBeVisible();
  await expect(page.getByText(/^From your answer in the Behavioral mock/)).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Situation' })).toHaveValue('Disagreement about a launch date');
  await expect(page.getByRole('checkbox', { name: 'Conflict' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'EM', exact: true })).toBeChecked();
  await expect(page.getByText('Missing: Task')).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  await page.getByRole('textbox', { name: 'Title' }).fill(TITLE);
  await page.getByRole('textbox', { name: 'Task' }).fill('Agree a launch date the team could keep.');
  await page.getByRole('textbox', { name: 'Result' }).fill('We shipped 2 weeks sooner than planned.');
  await expect(page.getByText('Missing: Task')).toHaveCount(0);
  await page.getByRole('button', { name: 'Save story' }).click();
  await expect(page).toHaveURL(/\/story-bank\/launch-date-disagreement$/);
  await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
  const file = await readFile(join(libraryDir, 'stories', 'launch-date-disagreement.md'), 'utf8');
  expect(file).toContain('source: feedback');
  expect(file).toContain('## Task\n\nAgree a launch date the team could keep.');

  await page.getByRole('link', { name: '← Story bank' }).click();
  const matrix = page.getByRole('table', { name: 'Stories by competency' });
  await expect(matrix.getByRole('row', { name: new RegExp(TITLE) }).getByText('strong fit')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Coverage' })).not.toContainText('No story for Conflict');
  await expectNoSeriousA11yIssues(page);

  await matrix.getByRole('link', { name: TITLE }).click();
  await expect(page.getByText(/Last rehearsed: never · Rehearsed 0 times/)).toBeVisible();
  await page.getByRole('button', { name: 'Rehearse this story' }).click();
  await expect(page).toHaveURL(/\/live\//);
  await expect(page.getByText(`Rehearsing: ${TITLE} · tell it in under two minutes`)).toBeVisible();
  await answerTwice(page);

  const panel = page.getByRole('region', { name: 'Story rehearsal' });
  await expect(panel.getByRole('link', { name: TITLE })).toBeVisible();
  await expect(panel.getByRole('listitem').filter({ hasText: 'Result:' })).toContainText('missed:');
  await expect(panel.getByRole('listitem').filter({ hasText: 'Task:' })).toContainText('not judged');
  await expect(panel).toContainText('Length: 27 words (aim for about 300)');
  await expect(panel).toContainText('Score 4/5');
  await expectNoSeriousA11yIssues(page);
  await panel.getByRole('button', { name: 'Set strength to 4' }).click();
  await expect(panel.getByText('Strength set to 4')).toBeVisible();

  await panel.getByRole('link', { name: TITLE }).click();
  await expect(page.getByText(new RegExp(`Last rehearsed: ${today()} · Rehearsed 1 time · last score`))).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Strength' })).toHaveValue('4');
});
