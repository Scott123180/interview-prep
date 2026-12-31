import { existsSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { answerByTyping } from './support/live.ts';

// A system design round (020) against the fake interviewer and grader in e2e/fixtures/ai-script.yaml.
// The diagram is drawn through the dev-only canvas hook (Excalidraw's own imperative API, D-332):
// two labeled boxes and an arrow bound to both. No CLI is ever started (constitution II, III).

const DIAGRAM = [
  { type: 'rectangle', id: 'client', x: 80, y: 80, width: 160, height: 80, label: { text: 'Client' } },
  { type: 'rectangle', id: 'api', x: 420, y: 80, width: 160, height: 80, label: { text: 'API server' } },
  { type: 'arrow', x: 240, y: 120, width: 180, height: 0, start: { id: 'client' }, end: { id: 'api' }, label: { text: 'upload' } },
];

type CanvasHook = { __designCanvas?: { draw: (skeletons: unknown[]) => void } };

async function seriousViolations(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  return violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

async function draw(page: Page) {
  await page.waitForFunction(() => (window as CanvasHook).__designCanvas !== undefined);
  await page.evaluate((skeletons) => (window as CanvasHook).__designCanvas!.draw(skeletons), DIAGRAM);
}

test('draw, talk through phases, end, read the design report and see the diagram in History', async ({ page }) => {
  const outside: string[] = [];
  const fonts: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.hostname !== '127.0.0.1' && url.protocol !== 'data:' && url.protocol !== 'blob:') outside.push(request.url());
    if (url.pathname.startsWith('/excalidraw-assets/fonts/')) fonts.push(url.pathname);
  });

  await page.goto('/question-bank/questions/design-photo-storage');
  await page.getByRole('link', { name: 'Practice this question' }).click();
  await expect(page.getByRole('radio', { name: /^System design/ })).toBeChecked();
  await expect(page.getByRole('radio', { name: '45 min' })).toBeChecked();
  await page.getByRole('button', { name: 'Start interview' }).click();

  await expect(page).toHaveURL(/\/live\/\d{4}-\d{2}-\d{2}-system-design-/);
  await expect(page.getByRole('heading', { level: 1, name: /^System design · / })).toBeVisible();
  const interviewer = page.getByRole('region', { name: 'Interviewer', exact: true });
  await expect(interviewer).toContainText('Start with the requirements.');
  await expect(page.getByText('Phase: Requirements')).toBeVisible();

  await draw(page);
  // Nothing on the canvas leads off the machine: no library browser, no external links, no web embeds (FR-004).
  const canvas = page.getByRole('group', { name: 'Drawing canvas' });
  await expect(canvas.locator('.default-sidebar-trigger')).toBeHidden();
  await canvas.getByRole('button', { name: 'Canvas menu' }).click();
  await expect(canvas.locator('.dropdown-menu')).toBeVisible();
  await expect(canvas.locator('a[href^="http"]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await canvas.getByTitle('More tools').click();
  await expect(canvas.getByText('Frame tool')).toBeVisible();
  await expect(canvas.getByText('Web Embed')).toBeHidden();
  await page.keyboard.press('Escape');
  await page.getByRole('textbox', { name: 'Notes' }).fill('- families share albums\n- photos up to 10 MB');
  await page.getByText('What the interviewer sees').click();
  await expect(page.locator('.diagram-text pre')).toContainText('Connections: Client → API server (upload)');

  await answerByTyping(page);
  await page.getByRole('textbox', { name: 'Your answer' }).fill('Families upload photos from the client to an API server.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(interviewer).toContainText('I see these components: Client; API server.');

  await page.getByRole('textbox', { name: 'Your answer' }).fill('Albums are shared with invited family members.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(page.getByText('The interviewer suggests moving to Estimates.')).toBeVisible();
  await page.getByRole('button', { name: 'Move on' }).click();
  await expect(page.getByText('Phase: Estimates')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Requirements, done/ })).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);

  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'End interview' }).click();

  const review = page.getByRole('region', { name: 'Phase review' });
  await expect(review).toBeVisible({ timeout: 15_000 });
  await expect(review.getByRole('row', { name: /^Requirements .* Clear users and sharing rules\.$/ })).toBeVisible();
  await expect(review.getByRole('row', { name: /^Deep dive Not reached/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Diagram comments' })).toContainText('Add object storage for the photo bytes');
  await expect(page.getByRole('img', { name: 'Requirements and scoping: 3 out of 5' })).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);

  const file = (await page.locator('code').first().textContent()) ?? '';
  const sessionDir = dirname(file);
  const scene = JSON.parse(readFileSync(`${sessionDir}/diagram.excalidraw`, 'utf8')) as { type: string; elements: { type: string }[] };
  expect(scene.type).toBe('excalidraw');
  expect(scene.elements.filter((e) => e.type === 'rectangle')).toHaveLength(2);
  expect(readFileSync(`${sessionDir}/notes.md`, 'utf8')).toBe('- families share albums\n- photos up to 10 MB');
  const session = readFileSync(file, 'utf8');
  expect(session).toContain('phase: estimates');
  expect(session).toContain('Components: ');
  expect(existsSync(`${sessionDir}/feedback.md`)).toBe(true);
  expect(readFileSync(`${sessionDir}/feedback.md`, 'utf8')).toContain('## Phase review');

  await page.goto(`/history/${sessionDir.split('/').at(-1)}`);
  const diagram = page.getByRole('region', { name: 'Diagram', exact: true });
  await expect(diagram.getByRole('group', { name: 'Final diagram (read-only)' }).locator('canvas').first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('region', { name: 'Notes', exact: true })).toContainText('families share albums');
  await expect(page.getByRole('heading', { name: 'Scratchpad' })).toHaveCount(0);

  // Offline: the canvas fonts come from the app, and nothing is fetched from another host (FR-004).
  expect(fonts.length).toBeGreaterThan(0);
  expect(outside).toEqual([]);
});
