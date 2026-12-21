import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { e2eEnvironment } from './support/servers.ts';

const { libraryDir } = e2eEnvironment('e2e');

// Journey: create a collection, add, open, remove, rename, delete (US5); Never practiced (US6).
test('build a hand-made collection and open Never practiced', async ({ page }) => {
  const name = `Loop ${Date.now()}`;
  const file = join(libraryDir, 'collections', `${name.toLowerCase().replace(/\s+/g, '-')}.yaml`);
  const yaml = () => readFileSync(file, 'utf8');
  const crumb = page.getByRole('heading', { level: 2 });
  const table = page.getByRole('table', { name: 'Questions' });

  await page.goto('/question-bank?tab=collections');
  await page.getByRole('textbox', { name: 'Collection name' }).fill(name);
  await page.getByRole('button', { name: 'Create collection' }).click();
  await expect(crumb).toHaveText(`Collections › ${name}`);
  expect(yaml()).toContain('kind: hand');

  await page.getByRole('tab', { name: 'Categories' }).click();
  await page.getByRole('group', { name: /^Coding/ }).getByRole('button', { name: /^Intervals, / }).click();
  await table.getByRole('checkbox', { name: 'Select Minimum number of meeting rooms' }).check();
  await table.getByRole('checkbox', { name: 'Select Merge overlapping meetings' }).check();
  await page.getByRole('combobox', { name: 'Collection' }).selectOption({ label: name });
  await page.getByRole('button', { name: 'Add to collection' }).click();
  await expect(page.getByRole('status')).toContainText(`Added 2 questions to "${name}".`);
  expect(yaml()).toContain('- coding-meeting-rooms');

  await page.getByRole('tab', { name: 'Collections' }).click();
  await page.getByRole('button', { name: new RegExp(`^${name}\\s*2 questions`) }).click();
  await expect(table.getByRole('row')).toHaveCount(3);
  await table.getByRole('checkbox', { name: 'Select Minimum number of meeting rooms' }).check();
  await page.getByRole('button', { name: 'Remove from collection' }).click();
  await expect(table.getByRole('row')).toHaveCount(2);
  expect(yaml()).not.toContain('coding-meeting-rooms');

  await page.getByRole('button', { name: 'Rename collection' }).click();
  await page.getByRole('textbox', { name: 'New name' }).fill(`${name} renamed`);
  await page.getByRole('button', { name: 'Save name' }).click();
  await expect(crumb).toHaveText(`Collections › ${name} renamed`);
  expect(yaml()).toContain(`name: ${name} renamed`);

  await page.getByRole('button', { name: /^Never practiced/ }).click();
  await expect(crumb).toHaveText('Collections › Never practiced');
  await expect(table.getByRole('link', { name: 'Managing an underperformer' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Rename collection' })).toHaveCount(0);
});
