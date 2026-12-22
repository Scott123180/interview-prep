import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { e2eEnvironment } from './support/servers.ts';

// Story candidates from the inbox (019): a personal document → a story candidate → Apply writes a
// draft story → Undo removes it. The extraction is the fake provider's answer in
// e2e/fixtures/ai-script.yaml; the document never leaves the machine in tests.

const { libraryDir } = e2eEnvironment('e2e');
const REVIEW = `Performance review 2025

Sam led the platform team this year and cut weekly on-call pages from 40 to 6 by rebuilding the alerts.`;
const SENTENCE = 'Story: Cutting on-call pages (ownership)';
const FILE = join(libraryDir, 'stories', 'cutting-on-call-pages.md');

test('apply an inbox story candidate as a draft story, then undo it', async ({ page }) => {
  await page.goto('/inbox');
  await page.getByRole('textbox', { name: 'Paste text' }).fill(REVIEW);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  const card = page.getByRole('article', { name: 'Performance review 2025' });
  await card.getByRole('button', { name: 'Extract suggestions' }).click();
  const row = card.getByRole('listitem').filter({ hasText: SENTENCE });
  await expect(row).toContainText('cut weekly on-call pages from 40 to 6');

  await row.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status')).toHaveText(`Applied: ${SENTENCE}.`);
  expect(existsSync(FILE)).toBe(true);
  await page.getByRole('link', { name: 'Story bank', exact: true }).click();
  const stories = page.getByRole('list', { name: 'Stories' });
  const item = stories.getByRole('listitem').filter({ hasText: 'Cutting on-call pages' });
  await expect(item.getByText('Draft')).toBeVisible();
  await expect(page.getByRole('table', { name: 'Stories by competency' }).getByRole('row', { name: /Cutting on-call pages/ }).getByText('partial fit')).toBeVisible();

  await page.goto('/inbox');
  await page.getByRole('region', { name: 'Recent changes' }).getByRole('button', { name: 'Undo Draft story: Cutting on-call pages' }).click();
  await expect(page.getByRole('status')).toHaveText(/^Undid/);
  await expect(row.getByRole('button', { name: 'Apply' })).toBeVisible();
  expect(existsSync(FILE)).toBe(false);
  await page.goto('/story-bank');
  await expect(page.getByRole('heading', { level: 1, name: 'Story bank' })).toBeVisible();
  await expect(stories.getByText('Cutting on-call pages')).toHaveCount(0);
});
