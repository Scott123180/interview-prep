import AxeBuilder from '@axe-core/playwright';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { e2eEnvironment } from './support/servers.ts';

const { tmpDir, libraryDir } = e2eEnvironment('e2e');

test('the library folder can be changed, is created and persists', async ({ page }) => {
  await page.goto('/today');
  await page.getByRole('navigation', { name: 'App' }).getByRole('link', { name: 'Settings' }).click();
  const library = page.getByRole('region', { name: 'Library' });
  const field = library.getByRole('textbox', { name: 'Library folder' });
  await expect(field).toHaveValue(libraryDir);

  const newLibrary = join(tmpDir, 'moved', 'library');
  await field.fill(newLibrary);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(library.getByRole('status')).toContainText('Saved');
  expect(existsSync(newLibrary)).toBe(true);

  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Library folder' })).toHaveValue(newLibrary);

  await page.getByRole('textbox', { name: 'Library folder' }).fill('relative/path');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(library.getByRole('status')).toContainText('Use a full path');
  await expect(page.getByRole('textbox', { name: 'Library folder' })).toHaveAttribute('aria-invalid', 'true');
});

// Runs after every other spec (the settings project), so changing the voices cannot disturb them.
test('picking a voice that is not installed downloads it and selects it; Restore defaults puts voices back (025)', async ({ page }) => {
  await page.goto('/settings');
  const voices = page.getByRole('region', { name: 'Voices' });
  await expect(voices.getByRole('combobox', { name: 'Voice to download' })).toHaveCount(0);
  const interviewer = voices.getByRole('combobox', { name: 'Interviewer voice' });
  await interviewer.selectOption({ label: 'Ryan (US English, medium) · download, about 63 MB' });
  await expect(voices.getByRole('status')).toHaveText(/Saved: interviewer voice Ryan/);
  await expect(interviewer).toHaveValue('en_US-ryan-medium');
  expect(readFileSync(join(tmpDir, 'tts.yaml'), 'utf8')).toContain('interviewer_voice: en_US-ryan-medium');
  const { violations } = await new AxeBuilder({ page }).include('section[aria-labelledby="voices-title"]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);

  await voices.getByRole('button', { name: 'Restore defaults' }).click();
  await voices.getByRole('group', { name: 'Restore defaults?' }).getByRole('button', { name: 'Restore defaults' }).click();
  await expect(voices.getByRole('status')).toHaveText('Defaults restored: Interviewer voice.');
  await expect(interviewer).toHaveValue('auto');
  await expect(voices.getByText('Voices use the defaults.')).toBeVisible();
});

// The real container tool on this machine (033): rootless Podman with every image set up by
// `npm run coding:images`; the test fails, never skips, when that is not so.
test('the Code runner section names the container tool and shows every language set up (033)', async ({ page }) => {
  await page.goto('/settings#code-runner-title');
  const runner = page.getByRole('region', { name: 'Code runner' });
  await expect(runner.getByText(/^(Podman|Docker) [\d.]+.*ready\./)).toBeVisible({ timeout: 15_000 });
  const rows = runner.getByRole('row');
  await expect(rows).toHaveCount(7);
  for (const language of ['Python', 'TypeScript, JavaScript', 'Java', 'C++', 'Go', 'Ruby']) await expect(rows.filter({ has: page.getByRole('rowheader', { name: language, exact: true }) })).toContainText('Set up');
  await expect(runner.getByRole('button', { name: /Set up languages/ })).toHaveCount(0);
  await runner.getByRole('button', { name: 'Check again' }).click();
  await expect(runner.getByRole('status')).toHaveText(/^Checked: (Podman|Docker)/);
  const { violations } = await new AxeBuilder({ page }).include('section[aria-labelledby="code-runner-title"]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
});
