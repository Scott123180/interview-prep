import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { answerByTyping } from './support/live.ts';

// A coding round (021) against the fake interviewer, coach and grader in e2e/fixtures/ai-script.yaml.
// The code runs for real in the local runner (Python), so Run and Submit show real results. No AI
// CLI is ever started (constitution II, III).

const SOLUTION = [
  'def twoPayments(payments, refund):',
  '    seen = {}',
  '    for j, x in enumerate(payments):',
  '        if refund - x in seen:',
  '            return [seen[refund - x], j]',
  '        seen[x] = j',
  '    return []',
  '',
].join('\n');

async function seriousViolations(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  return violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

/** Replace the editor's text the way typing does (CodeMirror's own input handling). */
async function typeCode(page: Page, code: string) {
  const editor = page.getByRole('textbox', { name: 'Code editor, Python' });
  await editor.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(code);
}

test('write code, run the examples, take a hint, submit, end, read the coding report and see the code in History', async ({ page }) => {
  await page.goto('/question-bank/questions/coding-two-payments');
  await page.getByRole('link', { name: 'Practice this question' }).click();
  await expect(page.getByRole('radio', { name: /^Coding/ })).toBeChecked();
  await expect(page.getByRole('radio', { name: '45 min' })).toBeChecked();
  await page.getByRole('button', { name: 'Start interview' }).click();

  await expect(page).toHaveURL(/\/live\/\d{4}-\d{2}-\d{2}-coding-/);
  const interviewer = page.getByRole('region', { name: 'Interviewer', exact: true });
  await expect(interviewer).toContainText('find two payments that add up to a refund');
  await expect(page.getByText('Phase: Clarify')).toBeVisible();
  await expect(page.getByRole('region', { name: /Find two payments/ })).toContainText('twoPayments([1250, 399, 5000, 850, 2100], 2100) → [0, 3]');
  await expect(page.getByRole('textbox', { name: 'Code editor, Python' })).toContainText('def twoPayments(payments, refund):');

  // Escape then Tab leaves the editor (keyboard access, contracts/ui.md).
  await page.getByRole('textbox', { name: 'Code editor, Python' }).click();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('textbox', { name: 'Code editor, Python' })).not.toBeFocused();

  await typeCode(page, SOLUTION);
  await page.getByRole('button', { name: 'Run tests' }).click();
  const tests = page.getByRole('region', { name: 'Tests', exact: true });
  await expect(tests.getByText('Run: 2 of 2 examples passed')).toBeVisible({ timeout: 15_000 });

  await page.getByRole('button', { name: 'Reveal hint 1 of 3' }).click();
  await expect(page.getByRole('region', { name: 'Hints' })).toContainText('which other amount would complete the refund?');

  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(tests.getByText('Submit: 2 of 2 visible tests passed · hidden tests: 7 of 7 passed')).toBeVisible({ timeout: 15_000 });
  expect(await seriousViolations(page)).toEqual([]);

  await answerByTyping(page);
  await page.getByRole('textbox', { name: 'Your answer' }).fill('It is one pass with a map from amount to index.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(interviewer).toContainText('I see your submit: Python: 2 of 2 visible tests passed');

  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'End interview' }).click();

  await expect(page.getByRole('region', { name: 'Tests · Python' })).toContainText('2 of 2 visible tests passed · hidden tests: 7 of 7 passed', { timeout: 15_000 });
  const hints = page.getByRole('region', { name: 'Hints used' });
  await expect(hints).toContainText('which other amount would complete the refund?');
  await expect(hints).toContainText('Independence is capped at 4/5');
  await expect(page.getByRole('img', { name: 'Independence: 4 out of 5' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Code comments' })).toContainText('Line 2: Name the map by what it holds.');
  expect(await seriousViolations(page)).toEqual([]);

  const file = (await page.getByText('Report saved to').locator('code').textContent()) ?? '';
  const sessionDir = dirname(file);
  expect(readFileSync(`${sessionDir}/solution.py`, 'utf8')).toBe(SOLUTION);
  expect(readFileSync(`${sessionDir}/feedback.md`, 'utf8')).toContain('## Code comments');

  await page.goto(`/history/${sessionDir.split('/').at(-1)}`);
  await expect(page.getByRole('textbox', { name: 'Final code, Python' })).toContainText('seen[x] = j', { timeout: 15_000 });
  await expect(page.getByRole('region', { name: 'Test results' })).toContainText('hidden tests: 7 of 7 passed');
});
