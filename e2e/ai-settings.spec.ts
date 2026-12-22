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

  await ai.getByRole('button', { name: 'Test Grader' }).click();
  await expect(ai.getByRole('row', { name: /Grader/ })).toContainText(/works · \d+\.\d s/);

  await expect(ai.getByRole('combobox', { name: 'Company research provider' }).getByRole('option', { name: /Gemini/ })).toBeDisabled();

  await ai.getByRole('combobox', { name: 'Interviewer provider' }).selectOption('antigravity');
  await expect(ai.getByRole('status')).toContainText('Saved: Interviewer uses Gemini (agy) · Gemini Hydrogen · effort low.');
  await expect(ai.getByRole('combobox', { name: 'Interviewer model' }).getByRole('option')).toHaveText(['Gemini Hydrogen', 'Gemini Helium']);
});
