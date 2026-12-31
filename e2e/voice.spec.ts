import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Voice answers with the fake speech to text (e2e/fixtures/stt-script.yaml) and Chromium's fake
// microphone; headless, no model, no real device (constitution III, D-252).

const HEARD = 'Um, the situation was a launch date disagreement and I brought data to the team, you know.';

test('answer by push to talk: record, review, edit, send; delivery is shown and saved', async ({ page }) => {
  await page.goto('/practice?tab=all');
  await page.getByRole('radio', { name: '1 question' }).check();
  await page.getByRole('combobox', { name: 'Subcategory' }).selectOption({ label: 'Conflict' });
  await expect(page.getByRole('radio', { name: 'Push to talk' })).toBeChecked();
  await expect(page.getByText(/Voice is transcribed on this computer/)).toBeVisible();
  await page.getByRole('button', { name: 'Start interview' }).click();

  const log = page.getByRole('log', { name: 'Conversation' });
  await expect(log).toContainText('Tell me about a time you strongly disagreed with someone at work.');
  const voice = page.getByRole('region', { name: 'Voice answer' });
  // Only the chosen mode's input shows (026, D-420).
  await expect(page.getByRole('textbox', { name: 'Your answer' })).toHaveCount(0);
  await expect(page.getByText('No answer yet for this question')).toBeVisible();
  await voice.getByRole('button', { name: 'Start answering' }).click();
  await expect(voice.getByRole('button', { name: 'Stop recording' })).toHaveAttribute('aria-pressed', 'true');
  await expect(voice.getByLabel('Recording time')).toHaveText('0:01');
  await voice.getByRole('button', { name: 'Stop recording' }).click();

  const review = page.getByRole('region', { name: 'Review before sending' });
  const transcript = review.getByRole('textbox', { name: 'Transcript' });
  await expect(transcript).toHaveValue(HEARD);
  await expect(page.getByRole('heading', { name: 'This answer (not sent yet)' })).toBeVisible();
  const delivery = page.getByRole('list', { name: 'Delivery' });
  await expect(delivery).toContainText('Fillers 2 (um ×1, you know ×1)');
  await expect(delivery).toContainText('Long pauses 1 (longest');

  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);

  await transcript.fill('The situation was a launch date disagreement and I brought data to the team, you know.');
  await review.getByRole('button', { name: 'Send answer' }).click();
  await expect(log).toContainText('What would you do differently next time?');
  await expect(page.getByText('This session: 1 voice answer', { exact: false })).toBeVisible();
  await expect(log).toContainText('YouThe situation was a launch date disagreement');
  await expect(page.getByRole('heading', { name: 'Last voice answer · Question 1' })).toBeVisible();
  await expect(page.getByText(/^Time to start, last answer: \d+(\.\d)? s$/)).toBeVisible();
  await expect(page.getByText(/^Words for this question: \d+$/)).toBeVisible();

  // Typing is one choice away; then only the typed box shows.
  await page.getByRole('radio', { name: 'Typing' }).check();
  await expect(voice).toHaveCount(0);
  await page.getByRole('textbox', { name: 'Your answer' }).fill('I would involve the team earlier.');
  await page.getByRole('textbox', { name: 'Your answer' }).press('Control+Enter');
  await expect(page.getByText('Interview complete.')).toBeVisible();
  await page.getByRole('link', { name: 'See your feedback' }).click();

  const card = page.getByRole('region', { name: 'Delivery' });
  await expect(card).toContainText('Answered by voice: 1 of 2 answers');
  await expect(card).toContainText(/Average time to start \d+(\.\d)? s · longest \d+(\.\d)? s \(Question 1\)/);
  const file = (await page.locator('code').first().textContent()) ?? '';
  const text = readFileSync(file, 'utf8');
  expect(text).toContain('answer_by: push-to-talk');
  expect(text).toMatch(/delivery:\n {2}- answer: 1\n/);
  expect(text).toMatch(/time_to_start:\n {2}- answer: 1\n {4}seconds: [\d.]+\n {2}- answer: 2\n/);
  expect(text).toContain('**You:** The situation was a launch date disagreement and I brought data to the team, you know.');
});

test('Settings › Speech to text: status, test microphone, save a setting', async ({ page }) => {
  await page.goto('/settings');
  const section = page.getByRole('region', { name: 'Speech to text' });
  await expect(section).toContainText('Ready (test mode)');
  await expect(section).toContainText('Audio never leaves it and is never sent to an AI provider.');
  await expect(page.getByRole('row', { name: /Speech to text/ })).toContainText('Ready (test mode)');

  await section.getByRole('button', { name: 'Test microphone' }).click();
  await expect(section.getByRole('status')).toContainText('Recording for up to 5 seconds');
  await page.waitForTimeout(700);
  await section.getByRole('button', { name: 'Stop' }).click();
  await expect(section.getByRole('status')).toContainText(`Passed: heard “${HEARD}”`);

  const launch = section.getByRole('checkbox', { name: 'Start speech to text when the app starts' });
  await launch.check();
  await expect(section.getByRole('status')).toContainText('Saved: speech to text starts with the app.');
  await launch.uncheck();
  await expect(section.getByRole('status')).toContainText('Saved: speech to text starts at your first recording.');
});
