import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { e2eEnvironment } from './support/servers.ts';

// Runs against the fake AI provider (AI_PROVIDER=fake): no CLI is ever started (constitution II, III).
const { tmpDir } = e2eEnvironment('e2e');
const personalFile = join(tmpDir, 'ai.yaml');

test('the AI table shows each job, saves a change, tests a job and keeps research on Claude', async ({ page }) => {
  await page.goto('/settings');
  const ai = page.getByRole('region', { name: 'AI, per job' });
  await expect(ai.getByText('Test mode: AI calls use the fake provider.')).toBeVisible();
  await expect(ai.getByText(/Audio never leaves this computer/)).toBeVisible();
  for (const job of ['Interviewer', 'Coach and plan', 'Grader', 'Planner', 'Import and extraction', 'Company research']) {
    await expect(ai.getByRole('combobox', { name: `${job} model` })).toHaveValue('claude-opus-5-5');
  }

  await ai.getByRole('combobox', { name: 'Grader model' }).selectOption({ label: 'Sonnet 5.5' });
  await expect(ai.getByRole('status')).toHaveText('Saved: Grader uses Claude · Sonnet 5.5 · effort high.');
  expect(readFileSync(personalFile, 'utf8')).toContain('grader: { provider: claude, model: claude-sonnet-5-5, effort: high }');
  await page.reload();
  await expect(ai.getByRole('combobox', { name: 'Grader model' })).toHaveValue('claude-sonnet-5-5');

  await expect(ai.getByText(/Test model sends one short prompt/)).toBeVisible();
  await ai.getByRole('button', { name: 'Test model for Grader' }).click();
  await expect(ai.getByRole('row', { name: /Grader/ })).toContainText(/Passed: Claude · Sonnet 5\.5 answered in \d+\.\d s/);

  await expect(ai.getByRole('combobox', { name: 'Company research provider' }).getByRole('option', { name: /Gemini/ })).toBeDisabled();

  await ai.getByRole('combobox', { name: 'Interviewer provider' }).selectOption('antigravity');
  await expect(ai.getByRole('status')).toContainText('Saved: Interviewer uses Gemini (agy) · Gemini Hydrogen · effort low.');
  await expect(ai.getByRole('combobox', { name: 'Interviewer model' }).getByRole('option')).toHaveText(['Gemini Hydrogen', 'Gemini Helium']);

  // Restore defaults (025): the changed jobs are listed, then every job is back to config/ai.yaml.
  await ai.getByRole('button', { name: 'Restore defaults' }).click();
  const confirm = ai.getByRole('group', { name: 'Restore defaults?' });
  await expect(confirm.getByRole('listitem')).toHaveText([/^Interviewer: Gemini/, /^Grader: Claude · Sonnet 5\.5/]);
  await confirm.getByRole('button', { name: 'Restore defaults' }).click();
  await expect(ai.getByRole('status')).toHaveText('Defaults restored: Interviewer, Grader.');
  await expect(ai.getByRole('combobox', { name: 'Grader model' })).toHaveValue('claude-opus-5-5');
  await expect(ai.getByText('Every job uses the defaults.')).toBeVisible();
  expect(readFileSync(personalFile, 'utf8')).not.toMatch(/grader|interviewer/);
});

test('the AI table never scrolls sideways at laptop or phone widths (025, D-410)', async ({ page }) => {
  for (const width of [1440, 1280, 360]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/settings');
    const ai = page.getByRole('region', { name: 'AI, per job' });
    await expect(ai.getByRole('button', { name: 'Test model for Company research' })).toBeVisible();
    const overflow = await page.evaluate(() => {
      const box = document.querySelector('.ai-table-wrap')!;
      return { box: box.scrollWidth - box.clientWidth, page: document.documentElement.scrollWidth - window.innerWidth };
    });
    expect(overflow, `at ${width} px`).toEqual({ box: 0, page: 0 });
  }
});
