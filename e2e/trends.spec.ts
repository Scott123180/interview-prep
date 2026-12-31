import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { e2eEnvironment } from './support/servers.ts';

// One journey (022): a graded voice session dated now is written into the run's library, then
// History › Trends shows it. Other journeys add sessions in parallel, so exact numbers are left to
// the unit tests (research R8).

const { libraryDir } = e2eEnvironment('e2e');
const FIXTURE = 'e2e/fixtures/library/sessions/2026-12-09-behavioral-hiring-manager';
const ITEM = 'Trends canary item';

const pad = (n: number) => String(n).padStart(2, '0');
const localDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const DELIVERY = [
  'delivery:',
  ...[1, 2].flatMap((answer) => [
    `  - answer: ${answer}`, '    seconds: 120', '    words: 300', '    wpm: 150', '    fillers: { total: 6, counts: { um: 6 } }', '    pauses: { count: 0, longest: 0 }',
  ]),
].join('\n');

/** A copy of the graded fixture session, started a few minutes ago, with voice answers and one very weak rubric item. */
function writeGradedVoiceSession(): void {
  const now = new Date();
  const id = `${localDate(now)}-trends-journey`;
  const started = new Date(now.getTime() - 30 * 60_000).toISOString();
  const session = readFileSync(join(FIXTURE, 'session.md'), 'utf8')
    .replace(/^id: .*$/m, `id: ${id}`)
    .replace(/^started: .*$/m, `started: ${started}`)
    .replace(/^ended: .*$/m, `ended: ${new Date(now.getTime() - 60_000).toISOString()}`)
    // Own question ids, so the journey adds no attempt to the fixture questions other journeys count.
    .replace(/^questions: .*$/m, 'questions: [trends-journey-incident, trends-journey-requirements]')
    .replace(/^role: .*\n^round: .*\n/m, '')
    .replace(/^delivery:\n(?:^ {2,}.*\n)+/m, `${DELIVERY}\n`);
  const feedback = readFileSync(join(FIXTURE, 'feedback.md'), 'utf8')
    .replace(/^session: .*$/m, `session: ${id}`)
    .replace(/^ {4}id: behavioral-led-incident$/m, '    id: trends-journey-incident')
    .replace(/^ {4}id: behavioral-unclear-requirements$/m, '    id: trends-journey-requirements')
    .replace(/^dimensions:\n/m, `dimensions:\n  - { id: trends-canary, name: ${ITEM}, score: 1, comment: Weak., evidence: [] }\n`);
  const folder = join(libraryDir, 'sessions', id);
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'session.md'), session);
  writeFileSync(join(folder, 'feedback.md'), feedback);
}

async function openTrends(page: Page) {
  await page.goto('/history');
  await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible();
  await page.getByRole('tab', { name: 'Trends' }).click();
}

test.describe('History › Trends', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('shows type averages, the weakest rubric items and delivery from the last 30 days', async ({ page }) => {
    writeGradedVoiceSession();
    await openTrends(page);

    const types = page.getByRole('region', { name: 'Average score by type, last 30 days' });
    await expect(types.getByRole('listitem').filter({ hasText: 'Behavioral' })).toContainText(/from \d+ sessions?/);
    await expect(page.getByRole('region', { name: 'Weakest rubric items' }).getByRole('listitem').filter({ hasText: ITEM })).toContainText('1');
    const delivery = page.getByRole('region', { name: 'Delivery' });
    await expect(delivery.getByRole('group', { name: 'Fillers per minute' })).toContainText(/\d/);
    await expect(delivery.getByRole('group', { name: 'Average answer length' })).toContainText('target 2–3 min');
    await expect(delivery.getByRole('group', { name: 'Speaking pace' })).toContainText(/\d+ wpm/);
    // The copied session keeps the fixture's time to start (026).
    await expect(delivery.getByRole('group', { name: 'Time to start' })).toContainText(/\d+(\.\d)? s/);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });
});
