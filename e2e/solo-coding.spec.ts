import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Solo coding practice (036) against the fake grader in e2e/fixtures/ai-script.yaml. The code runs
// for real in a container (033's runner, no host fallback). No AI CLI is ever started.

const PROBLEM = 'coding-majority-vote';
const TITLE = 'The value with a majority';
const REFERENCE = readFileSync(join(import.meta.dirname, '..', 'apps', 'server', 'src', 'coding', 'reference', `${PROBLEM}.py`), 'utf8');
const WRONG = 'def majority(votes):\n    return votes[0]\n';

async function seriousViolations(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  return violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

async function typeCode(page: Page, code: string) {
  await page.getByRole('textbox', { name: 'Code editor, Python' }).click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(code);
}

/** Every pill, tag and button in the header keeps its text inside, and the header keeps them all in view (D-557). */
async function spilled(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.ws-head button, .ws-head .tag, .ws-head a, .ws-toolbar button, .tabs-pane .tab')]
      .filter((el) => el.checkVisibility() && el.scrollWidth > el.clientWidth + 1)
      .map((el) => `${el.textContent ?? ''} (${el.scrollWidth} > ${el.clientWidth})`)
      // Nothing may run past the header's edge either, where the window would cut it off (036 gate).
      .concat([...document.querySelectorAll<HTMLElement>('.ws-head')].filter((head) => head.scrollWidth > head.clientWidth + 1).map((head) => `header (${head.scrollWidth} > ${head.clientWidth})`)),
  );
}

test('solve a problem on my own: Solve problems, run, submit, result, review, reference, then History', async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto('/practice?tab=solve');
  await expect(page.getByRole('tab', { name: 'Solve problems' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('searchbox', { name: 'Search problems' }).fill('majority');
  // Other specs share the library and may set any plan level; this journey is about solving, not the level filter.
  const myLevel = page.getByRole('checkbox', { name: /Only my level/ });
  if (await myLevel.count()) await myLevel.uncheck();
  await page.getByRole('table', { name: 'Problems' }).getByRole('link', { name: TITLE }).click();

  await expect(page).toHaveURL(new RegExp(`/solo/${PROBLEM}$`));
  await expect(page.getByRole('heading', { level: 1, name: TITLE })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Interviewer' })).toHaveCount(0);
  const { height, inner } = await page.evaluate(() => ({ height: document.documentElement.scrollHeight, inner: window.innerHeight }));
  expect(height).toBeLessThanOrEqual(inner);

  await typeCode(page, WRONG);
  await page.getByRole('button', { name: 'Run tests' }).click();
  const results = page.getByRole('region', { name: 'Test results', exact: true });
  await expect(results.getByRole('status')).toContainText(/^Run: \d of \d examples passed/, { timeout: 45_000 });

  await typeCode(page, REFERENCE);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(results.getByRole('heading', { name: 'Solved' })).toBeVisible({ timeout: 45_000 });
  await expect(results).toContainText(/hidden tests (\d+) of \1 · Python/);
  await expect(results).toContainText('Reference complexity');
  expect(await seriousViolations(page)).toEqual([]);

  await results.getByRole('button', { name: 'Review my solution' }).click();
  await expect(results).toContainText('Line 2: Name the pair for what it holds');
  await results.getByRole('button', { name: 'Show reference solution (Python)' }).click();
  await expect(results.getByRole('textbox', { name: 'Reference solution, Python' })).toContainText('candidate');

  await page.goto('/history');
  const row = page.getByRole('main').getByRole('listitem').filter({ hasText: `Solo coding · ${TITLE}` }).first();
  await expect(row).toContainText('Solved');
  await row.getByRole('link').click();
  await expect(page).toHaveURL(/\/history\/solo\//);
  await expect(page.getByRole('heading', { level: 1, name: `Solo coding — ${TITLE}` })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Review' })).toContainText('Correct');
  expect(await seriousViolations(page)).toEqual([]);
});

test('the solo header fits at every width and a phone gets the tab bar (D-557)', async ({ page }) => {
  await page.goto(`/solo/${PROBLEM}`);
  await expect(page.getByRole('heading', { level: 1, name: TITLE })).toBeVisible();
  for (const width of [1440, 1280, 1100, 1000, 900, 800, 600, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(() => spilled(page), { message: `at ${width} px` }).toEqual([]);
  }
  await page.setViewportSize({ width: 360, height: 740 });
  const areas = page.getByRole('tablist', { name: 'Solve areas' });
  await areas.getByRole('tab', { name: 'Problem' }).click();
  await expect(page.getByRole('region', { name: 'Problem', exact: true })).toContainText('majority');
});
