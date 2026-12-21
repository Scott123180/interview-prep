import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { e2eEnvironment } from './support/servers.ts';

const { libraryDir } = e2eEnvironment('e2e');
const BUILT_IN = join(import.meta.dirname, '..', 'content', 'questions', 'coding', 'intervals', 'coding-meeting-rooms.md');

// Journey: add a question (US3), then edit a built-in one into a library copy and revert it (US4, US7).
test('add a question, then edit a built-in question into your own copy', async ({ page }) => {
  const title = `Missed deadline ${Date.now()}`;
  const id = title.toLowerCase().replace(/\s+/g, '-');

  await page.goto('/question-bank');
  await page.getByRole('link', { name: 'Add question' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Add question' })).toBeVisible();
  await page.getByRole('button', { name: 'Save question' }).click();
  await expect(page.getByLabel('Question text')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel('Question text')).toBeFocused();

  await page.getByLabel('Title', { exact: true }).fill(title);
  await page.getByLabel('Question text').fill('Tell me about a time your team missed a deadline.');
  await page.getByLabel('Subcategory', { exact: true }).selectOption({ label: 'Failure' });
  await page.getByLabel('Signals', { exact: true }).fill('Raised the risk early\nOwned the miss');
  await page.getByRole('button', { name: 'Save question' }).click();

  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  const rel = `questions/behavioral/failure/${id}.md`;
  await expect(page.getByText(rel, { exact: false }).first()).toBeVisible();
  const file = readFileSync(join(libraryDir, rel), 'utf8');
  expect(file).toContain(`id: ${id}`);
  expect(file).toContain('source: mine');
  expect(file).toContain('  - Owned the miss');

  const before = readFileSync(BUILT_IN, 'utf8');
  await page.goto('/question-bank/questions/coding-meeting-rooms');
  await page.getByRole('link', { name: 'Edit' }).click();
  const followUps = page.getByLabel('Follow-ups', { exact: true });
  await followUps.fill(`${await followUps.inputValue()}\nHow would you test it?`);
  await page.getByRole('button', { name: 'Save question' }).click();

  await expect(page.getByRole('region', { name: 'Likely follow-ups' })).toContainText('How would you test it?');
  await expect(page.getByText(/Your copy of a built-in question/)).toBeVisible();
  const copy = join(libraryDir, 'questions/coding/intervals/coding-meeting-rooms.md');
  expect(readFileSync(copy, 'utf8')).toContain('source: built-in');
  expect(readFileSync(BUILT_IN, 'utf8')).toBe(before);

  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'Revert to built-in' }).click();
  await expect(page.getByRole('status')).toContainText('Reverted "Minimum number of meeting rooms" to the built-in version.');
  expect(existsSync(copy)).toBe(false);
});
